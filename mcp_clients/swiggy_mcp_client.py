"""Client for Swiggy's official Instamart MCP server (Streamable HTTP + OAuth bearer).

Reference: https://mcp.swiggy.com/builders/docs/reference/instamart/

Every call is made with one user's own access token. There is no shared token
and no offline catalogue: if Swiggy does not answer, the caller gets an error.
"""
from __future__ import annotations

import asyncio
import json
import logging
import os
import random
import re
from contextvars import ContextVar
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional
from urllib.parse import urlparse

from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client
from mcp.shared._httpx_utils import create_mcp_http_client

logger = logging.getLogger("uvicorn.error.swiggy")  # also shown in the backend terminal


def log_to_file() -> None:
    """Keep Swiggy's answers in logs/swiggy.log on a laptop, where they are easy to share."""
    if os.getenv("RENDER") or logger.handlers:
        return
    folder = Path(__file__).resolve().parent.parent / "logs"
    folder.mkdir(exist_ok=True)
    handler = logging.FileHandler(folder / "swiggy.log", encoding="utf-8", delay=True)
    handler.setFormatter(logging.Formatter("%(asctime)s %(message)s"))
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)


DEFAULT_SERVER_URL = "https://mcp.swiggy.com/im"
LIVE_SOURCE = "live_swiggy_mcp"
MOCK_SOURCE = "mock_swiggy_mcp"

_RETRYABLE_STATUS = {429, 500, 502, 503, 504}
_MAX_ATTEMPTS = 3


class SwiggyError(Exception):
    """Swiggy answered with a failure. The message is safe to show to the user."""


class SwiggyAuthError(SwiggyError):
    """The user must connect Swiggy again."""


class SwiggyUnavailableError(SwiggyError):
    """No usable answer arrived, so the outcome of the call is unknown."""


@dataclass(frozen=True)
class SwiggyAccess:
    """What the search agent needs to act for the signed-in user."""

    access_token: str
    address_id: str
    address_label: str


# Set per request by the API. LangGraph copies the context into its worker
# threads, so concurrent users never see each other's token.
current_swiggy_access: ContextVar[Optional[SwiggyAccess]] = ContextVar(
    "current_swiggy_access", default=None
)


def server_url() -> str:
    return os.getenv("SWIGGY_MCP_URL", "").strip() or DEFAULT_SERVER_URL


def data_source() -> str:
    """Only Swiggy's own HTTPS host may be labelled live."""
    parsed = urlparse(server_url())
    if parsed.scheme == "https" and parsed.hostname == "mcp.swiggy.com":
        return LIVE_SOURCE
    return MOCK_SOURCE


class SwiggyMCPClient:
    def __init__(self, access_token: str, url: Optional[str] = None) -> None:
        if not access_token:
            raise SwiggyAuthError("Connect your Swiggy account first.")
        self._access_token = access_token
        self._url = url or server_url()

    # ---- Instamart tools ----

    async def get_addresses(self) -> list[dict[str, Any]]:
        addresses: list[dict[str, Any]] = []
        for page in range(1, 6):
            data = await self._read("get_addresses", {"page": page, "pageSize": 10})
            addresses.extend(data.get("addresses") or [])
            if not (data.get("pagination") or {}).get("hasMore"):
                break
        return addresses

    async def search_products(self, query: str, address_id: str) -> list[dict[str, Any]]:
        data = await self._read("search_products", {"query": query, "addressId": address_id})
        return data.get("products") or []

    async def get_cart(self) -> dict[str, Any]:
        return await self._read("get_cart", {})

    async def update_cart(self, address_id: str, items: list[dict[str, Any]]) -> dict[str, Any]:
        """Replace the whole cart. Repeating the same call gives the same cart."""
        return await self._read("update_cart", {"selectedAddressId": address_id, "items": items})

    async def get_orders(self) -> list[dict[str, Any]]:
        data = await self._read("get_orders", {"count": 10, "orderType": "INSTAMART"})
        return data.get("orders") or []

    async def checkout(self, address_id: str, payment_method: str = "Cash") -> dict[str, Any]:
        """Place the order. Never retried: Swiggy does not de-duplicate checkout."""
        return await self._call(
            "checkout", {"addressId": address_id, "paymentMethod": payment_method}
        )

    # ---- Transport ----

    async def _read(self, tool: str, arguments: dict[str, Any]) -> dict[str, Any]:
        """Call a tool that is safe to repeat, backing off when Swiggy is busy."""
        for attempt in range(1, _MAX_ATTEMPTS + 1):
            try:
                return await self._call(tool, arguments)
            except SwiggyUnavailableError as exc:
                if attempt == _MAX_ATTEMPTS:
                    raise
                wait = getattr(exc, "retry_after", None)
                if wait is None:
                    wait = 0.5 * 2 ** (attempt - 1) + random.uniform(0, 0.25)
                if wait > 10:
                    raise
                await asyncio.sleep(wait)
        raise AssertionError("unreachable")

    async def _call(self, tool: str, arguments: dict[str, Any]) -> dict[str, Any]:
        failure: dict[str, Any] = {"status": None, "retry_after": None, "reason": "", "seen": ""}
        steps: list[str] = []

        async def note_failure(response: Any) -> None:
            steps.append(f"{_rpc_method(response.request)} {response.status_code}")
            # Servers answer 405 to the optional GET stream; that is not a failure.
            if response.request.method == "POST" and response.status_code >= 400:
                failure["status"] = response.status_code
                failure["retry_after"] = _seconds(response.headers.get("retry-after"))
                failure["reason"] = _refusal_reason(await response.aread())
                failure["seen"] = " ".join(
                    f"[{response.headers.get('content-type', 'no type')}] {response.text}".split()
                )[:400]

        http_client = create_mcp_http_client(
            headers={"Authorization": f"Bearer {self._access_token}", "User-Agent": "GANGU/1.0"}
        )
        http_client.event_hooks["response"].append(note_failure)
        try:
            async with asyncio.timeout(30):
                async with http_client:
                    async with streamable_http_client(
                        self._url, http_client=http_client
                    ) as streams:
                        async with ClientSession(streams[0], streams[1]) as session:
                            await session.initialize()
                            result = await session.call_tool(tool, arguments)
        except Exception as exc:
            # Never log the token, only what Swiggy said about it.
            logger.warning(
                "Swiggy %s failed. Steps: %s. Swiggy sent: %s. Error: %s",
                tool, ", ".join(steps) or "none", failure["seen"] or "nothing",
                "; ".join(f"{type(leaf).__name__}: {leaf}" for leaf in _leaf_errors(exc))[:300],
            )
            raise _transport_error(failure, exc) from exc
        return _unwrap(result)


def _rpc_method(request: Any) -> str:
    """The MCP step a request was for, such as initialize or tools/call."""
    try:
        return str(json.loads(request.content)["method"])
    except Exception:  # only used for logging, so it must never break a call
        return str(request.method)


def _refusal_reason(body: bytes) -> str:
    """Swiggy's own explanation from an HTTP error body, if it sent one."""
    # An MCP server may send its JSON inside a one-message event stream.
    lines = [line[5:] for line in body.splitlines() if line.startswith(b"data:")]
    try:
        payload = json.loads(b"".join(lines) or body)
    except ValueError:
        return ""
    if not isinstance(payload, dict):
        return ""
    error = payload.get("error")
    nested = error.get("message") if isinstance(error, dict) else error
    reason = payload.get("error_description") or payload.get("message") or nested
    return str(reason or "")[:200]


def _seconds(value: Optional[str]) -> Optional[float]:
    try:
        return max(0.0, float(value)) if value else None
    except ValueError:
        return None


def _leaf_errors(exc: BaseException) -> list[BaseException]:
    if isinstance(exc, BaseExceptionGroup):
        return [leaf for inner in exc.exceptions for leaf in _leaf_errors(inner)]
    return [exc]


def _transport_error(failure: dict[str, Any], exc: Exception) -> SwiggyError:
    status = failure["status"]
    codes = {
        getattr(getattr(leaf, "error", None), "code", None) for leaf in _leaf_errors(exc)
    }
    said = f" Swiggy said: {failure['reason']}" if failure["reason"] else ""
    if status in (401, 419) or codes & {-32001}:
        return SwiggyAuthError(
            f"Swiggy ended this connection. Connect Swiggy again in Settings.{said}"
        )
    if status == 403 or codes & {-32003}:
        # The sign-in is fine but not allowed to do this, so signing in again would not help.
        return SwiggyError(f"Swiggy did not allow GANGU to do this.{said}")
    if status is not None and status not in _RETRYABLE_STATUS:
        return SwiggyError(f"Swiggy did not accept this request.{said}")
    error = SwiggyUnavailableError("Swiggy is not answering right now. Please try again shortly.")
    error.retry_after = failure["retry_after"]  # type: ignore[attr-defined]
    return error


def _unwrap(result: Any) -> dict[str, Any]:
    """Return the `data` object of Swiggy's envelope, or raise its error message."""
    is_error = bool(getattr(result, "is_error", getattr(result, "isError", False)))
    payload = getattr(result, "structured_content", getattr(result, "structuredContent", None))
    text = next((block.text for block in result.content if getattr(block, "text", None)), "")
    if not isinstance(payload, dict):
        try:
            payload = json.loads(text)
        except (TypeError, ValueError):
            payload = None
    if not isinstance(payload, dict):
        if is_error:
            raise SwiggyError(text[:300] or "Swiggy could not do this.")
        raise SwiggyUnavailableError("Swiggy sent an answer GANGU does not understand.")
    if is_error or payload.get("success") is False:
        message = (payload.get("error") or {}).get("message") if isinstance(payload.get("error"), dict) else None
        raise SwiggyError(str(message or payload.get("message") or text or "Swiggy could not do this.")[:300])
    data = payload.get("data", payload)
    if not isinstance(data, dict):
        raise SwiggyUnavailableError("Swiggy sent an answer GANGU does not understand.")
    return data


# ---- Turning Swiggy products into GANGU options ----

_UNITS = {
    "kg": ("g", 1000), "g": ("g", 1), "gm": ("g", 1), "gms": ("g", 1), "gram": ("g", 1), "grams": ("g", 1),
    "l": ("ml", 1000), "ltr": ("ml", 1000), "litre": ("ml", 1000), "litres": ("ml", 1000),
    "liter": ("ml", 1000), "liters": ("ml", 1000), "ml": ("ml", 1),
    "pc": ("pc", 1), "pcs": ("pc", 1), "piece": ("pc", 1), "pieces": ("pc", 1),
}


def _measure(text: Any) -> Optional[tuple[str, float]]:
    """Read '2 kg' as ('g', 2000). Returns None for anything less clear."""
    match = re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*([a-z]+)\s*", str(text or "").lower())
    if not match or match.group(2) not in _UNITS:
        return None
    unit, factor = _UNITS[match.group(2)]
    return unit, float(match.group(1)) * factor


def packs_needed(wanted: Any, pack: Any) -> Optional[int]:
    """How many packs make up the asked quantity, or None if it does not divide."""
    want, have = _measure(wanted), _measure(pack)
    if not want or not have or want[0] != have[0] or have[1] <= 0:
        return None
    count = want[1] / have[1]
    return int(count) if count >= 1 and count == int(count) else None


def to_options(
    products: list[dict[str, Any]], quantity: Any, access: SwiggyAccess, limit: int = 3
) -> list[dict[str, Any]]:
    """Best in-stock pack of each product, in Swiggy's own order."""
    options: list[dict[str, Any]] = []
    for product in products:
        candidates = []
        for variation in product.get("variations") or []:
            price = (variation.get("price") or {}).get("offerPrice")
            if not (
                variation.get("isInStockAndAvailable")
                and variation.get("spinId")
                and variation.get("skuId")
                and isinstance(price, (int, float))
                and price > 0
            ):
                continue
            packs = packs_needed(quantity, variation.get("quantityDescription"))
            if packs and packs > min(int(variation.get("maxQuantity") or 10), 10):
                packs = None
            candidates.append((packs is None, packs or 1, variation))
        if not candidates:
            continue
        # A pack that makes up the asked quantity wins, then the fewest packs.
        _, packs, variation = min(candidates, key=lambda entry: entry[:2])
        options.append(_option(product, variation, packs, access))
        if len(options) == limit:
            break
    return options


def _option(
    product: dict[str, Any], variation: dict[str, Any], packs: int, access: SwiggyAccess
) -> dict[str, Any]:
    name = str(variation.get("displayName") or product.get("displayName") or "Item")
    size = str(variation.get("quantityDescription") or "").strip()
    if size and size.lower() not in name.lower():
        name = f"{name}, {size}"
    if packs > 1:
        name = f"{name} x {packs}"
    sla = variation.get("sla") or {}
    unit = str(sla.get("unit") or "min").lower().replace("mins", "min")
    delivery = f"{sla['value']} {unit}" if sla.get("value") else None
    rating = variation.get("rating") or {}
    try:
        stars = float(rating.get("value"))
    except (TypeError, ValueError):
        stars = None
    return {
        "platform": "Swiggy Instamart",
        "found": True,
        "item_name": name,
        "brand": variation.get("brandName") or product.get("brand") or "",
        "price": round(float(variation["price"]["offerPrice"]) * packs, 2),
        "currency": "INR",
        "quantity": size or "1 unit",
        "availability": True,
        "stock_status": "in_stock",
        "delivery_time": delivery,
        "delivery_time_hours": 1,
        "rating": stars if stars is not None else 0,
        "image": variation.get("imageUrl"),
        "product_id": str(variation["spinId"]),
        "source": data_source(),
        "swiggy": {
            "spin_id": str(variation["spinId"]),
            "sku_id": str(variation["skuId"]),
            "packs": packs,
            "address_id": access.address_id,
            "address_label": access.address_label,
        },
    }
