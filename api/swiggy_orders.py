"""Two-step Swiggy Instamart ordering: show Swiggy's real bill, then place it.

Step 1 (`prepare`) puts the confirmed item in the user's Swiggy cart and reads
back the exact amount. Step 2 (`place`) runs only after the user accepts that
amount, and re-reads the cart so a changed price can never be charged silently.
"""
from __future__ import annotations

import re
import secrets
import threading
import time
from dataclasses import dataclass
from typing import Any, Optional

from mcp_clients.swiggy_mcp_client import SwiggyError, SwiggyMCPClient, SwiggyUnavailableError

REVIEW_TTL_SECONDS = 10 * 60


class UnknownOrderResult(Exception):
    """Checkout was sent but Swiggy's answer never arrived."""


@dataclass(frozen=True)
class CartReview:
    review_id: str
    user_id: str
    session_id: str
    address_id: str
    address_label: str
    spin_id: str
    sku_id: str
    packs: int
    amount: float
    bill: tuple[tuple[str, str], ...]
    item_name: str
    product: dict[str, Any]
    expires_at: float

    def public(self, *, simulated: bool, changed: bool = False) -> dict[str, Any]:
        return {
            "review_id": self.review_id,
            "item_name": self.item_name,
            "packs": self.packs,
            "address": self.address_label,
            "payment": "Cash on delivery",
            "bill": [{"label": label, "value": value} for label, value in self.bill],
            "amount": self.amount,
            "simulated": simulated,
            "changed": changed,
        }


class ReviewStore:
    def __init__(self) -> None:
        self._reviews: dict[str, CartReview] = {}
        self._lock = threading.Lock()

    def add(self, review: CartReview) -> None:
        with self._lock:
            now = time.time()
            # One live review per user: Swiggy keeps one cart per account.
            self._reviews = {
                key: value
                for key, value in self._reviews.items()
                if value.expires_at > now and value.user_id != review.user_id
            }
            self._reviews[review.review_id] = review

    def take(self, review_id: str, user_id: str, session_id: str) -> CartReview:
        """Return a review once. A second tap finds nothing, so it cannot order twice."""
        with self._lock:
            review = self._reviews.get(review_id)
            if review is None or review.user_id != user_id or review.session_id != session_id:
                raise LookupError("This bill has already been used or has expired.")
            del self._reviews[review_id]
        if review.expires_at < time.time():
            raise LookupError("This bill has already been used or has expired.")
        return review


review_store = ReviewStore()


def rupees(value: Any) -> Optional[float]:
    match = re.search(r"\d+(?:\.\d+)?", str(value if value is not None else "").replace(",", ""))
    return float(match.group()) if match else None


def _read_bill(cart: dict[str, Any], spin_id: str, packs: int) -> tuple[float, tuple, str]:
    """Check that the cart holds exactly the confirmed item, and return its bill."""
    if cart.get("cartAbsent"):
        raise SwiggyError(cart.get("cartAbsentReason") or "Your Swiggy cart is empty.")
    if cart.get("unserviceableItems"):
        raise SwiggyError("Swiggy cannot deliver this item to your address right now.")
    items = cart.get("items") or []
    matching = [item for item in items if str(item.get("spinId")) == spin_id]
    if not matching or not matching[0].get("isInStockAndAvailable", True):
        raise SwiggyError("This item just went out of stock. Please search again.")
    if len(items) != 1 or matching[0].get("quantity") != packs:
        raise SwiggyError("Your Swiggy cart does not match what you chose. Please search again.")
    methods = cart.get("availablePaymentMethods")
    if methods and not any(re.search(r"cash|cod", str(method), re.I) for method in methods):
        raise SwiggyError("Swiggy is not offering cash on delivery for this order.")
    breakdown = cart.get("billBreakdown") or {}
    amount = rupees((breakdown.get("toPay") or {}).get("value"))
    if amount is None:
        amount = rupees(cart.get("cartTotalAmount"))
    if not amount:
        raise SwiggyError("Swiggy did not send the total for this order.")
    bill = tuple(
        (str(line.get("label", "")), str(line.get("value", "")))
        for line in breakdown.get("lineItems") or []
    )
    return amount, bill, str(matching[0].get("itemName") or "")


async def prepare(
    client: SwiggyMCPClient, *, user_id: str, session_id: str, product: dict[str, Any]
) -> CartReview:
    chosen = product["swiggy"]
    await client.update_cart(
        chosen["address_id"],
        [{"spinId": chosen["spin_id"], "skuId": chosen["sku_id"], "quantity": chosen["packs"]}],
    )
    amount, bill, name = _read_bill(await client.get_cart(), chosen["spin_id"], chosen["packs"])
    review = CartReview(
        review_id=secrets.token_urlsafe(24),
        user_id=user_id,
        session_id=session_id,
        address_id=chosen["address_id"],
        address_label=chosen["address_label"],
        spin_id=chosen["spin_id"],
        sku_id=chosen["sku_id"],
        packs=chosen["packs"],
        amount=amount,
        bill=bill,
        item_name=product.get("item_name") or name,
        product=product,
        expires_at=time.time() + REVIEW_TTL_SECONDS,
    )
    review_store.add(review)
    return review


async def refresh(client: SwiggyMCPClient, review: CartReview) -> Optional[CartReview]:
    """Return a new review if Swiggy's bill changed since the user saw it."""
    cart = await client.get_cart()
    amount, _, _ = _read_bill(cart, review.spin_id, review.packs)
    address = (cart.get("selectedAddressDetails") or {}).get("id")
    if address and str(address) != review.address_id:
        raise SwiggyError("The delivery address in your Swiggy cart changed. Please search again.")
    if amount == review.amount:
        return None
    return await prepare(
        client, user_id=review.user_id, session_id=review.session_id, product=review.product
    )


async def checkout(client: SwiggyMCPClient, review: CartReview) -> str:
    """Place the order once and return Swiggy's order ID."""
    known = {str(order.get("orderId")) for order in await client.get_orders()}
    try:
        placed = await client.checkout(review.address_id)
    except SwiggyUnavailableError as exc:
        # The order may exist. Look before saying anything, and never send it twice.
        try:
            fresh = [
                str(order["orderId"])
                for order in await client.get_orders()
                if order.get("orderId") and str(order["orderId"]) not in known
            ]
        except SwiggyError:
            fresh = []
        if len(fresh) == 1:
            return fresh[0]
        raise UnknownOrderResult from exc
    order_id = placed.get("orderId")
    if not order_id:
        orders = placed.get("orders") or []
        done = [str(order["orderId"]) for order in orders if order.get("orderId") and not order.get("error")]
        if orders and not done:
            raise SwiggyError(str(orders[0].get("error") or "Swiggy could not place this order."))
        order_id = ", ".join(done)
    if not order_id:
        raise UnknownOrderResult
    return str(order_id)
