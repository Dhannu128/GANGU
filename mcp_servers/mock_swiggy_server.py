"""Local stand-in for Swiggy's Instamart MCP server, for tests and offline development.

It copies the documented protocol (OAuth with PKCE, Streamable HTTP, tool names and
response fields) but every product, price and order is made up. GANGU labels anything
that comes from here "Demo data" and never treats it as a real order.

Run:  python mcp_servers/mock_swiggy_server.py
Then start GANGU with:
    SWIGGY_MCP_URL=http://localhost:8001/im
    SWIGGY_AUTHORIZATION_URL=http://localhost:8001/auth/authorize
    SWIGGY_TOKEN_URL=http://localhost:8001/auth/token
    SWIGGY_REGISTRATION_URL=http://localhost:8001/auth/register
    SWIGGY_LOGOUT_URL=http://localhost:8001/auth/logout
"""
from __future__ import annotations

import base64
import hashlib
import secrets
from typing import Any, Optional
from urllib.parse import urlencode

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse, RedirectResponse

ADDRESSES = [
    {"id": "addr_home", "addressLine": "12 Sample Street, Prayagraj", "phoneNumber": "0000000000", "addressTag": "Home"},
    {"id": "addr_son", "addressLine": "4 Example Road, Lucknow", "phoneNumber": "0000000000", "addressTag": "Son"},
]


def _pack(spin: str, name: str, size: str, price: float, stock: bool = True) -> dict[str, Any]:
    return {
        "spinId": spin, "skuId": f"sku_{spin}", "quantityDescription": size, "displayName": name,
        "brandName": name.split()[0], "price": {"mrp": price + 10, "offerPrice": price},
        "isInStockAndAvailable": stock, "sla": {"value": "12", "unit": "MINS"},
        "rating": {"value": "4.4", "count": "1K"}, "maxQuantity": 5,
    }


CATALOG = {
    "atta": [
        ("Sample Whole Wheat Atta", [_pack("atta1", "Sample Whole Wheat Atta", "1 kg", 60), _pack("atta5", "Sample Whole Wheat Atta", "5 kg", 260)]),
        ("Demo Chakki Atta", [_pack("atta2", "Demo Chakki Atta", "2 kg", 118)]),
        ("Sold Out Atta", [_pack("atta9", "Sold Out Atta", "2 kg", 90, stock=False)]),
    ],
    "milk": [("Sample Toned Milk", [_pack("milk1", "Sample Toned Milk", "500 ml", 28), _pack("milk2", "Sample Toned Milk", "1 L", 54)])],
}


class MockSwiggy:
    """All state of one mock server, so tests can inspect and disturb it."""

    def __init__(self) -> None:
        self.codes: dict[str, dict[str, str]] = {}
        self.access: set[str] = set()
        self.refresh: set[str] = set()
        self.cart: list[dict[str, Any]] = []
        self.cart_address: Optional[str] = None
        self.orders: list[dict[str, Any]] = []
        self.calls: list[str] = []
        self.delivery_fee = 25.0
        self.fail_next: list[int] = []  # HTTP statuses for the next tool calls
        self.lose_checkout_reply = False
        self.expires_in = 5 * 24 * 60 * 60

    def issue_tokens(self) -> dict[str, Any]:
        access, refresh = secrets.token_urlsafe(24), secrets.token_urlsafe(24)
        self.access, self.refresh = {access}, {refresh}
        return {"access_token": access, "refresh_token": refresh, "token_type": "Bearer", "expires_in": self.expires_in}

    def tool(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        self.calls.append(name)
        return getattr(self, f"_{name}")(args)

    def _get_addresses(self, args: dict[str, Any]) -> dict[str, Any]:
        return {"addresses": ADDRESSES, "pagination": {"page": 1, "pageSize": 10, "total": 2, "totalPages": 1, "hasMore": False}}

    def _search_products(self, args: dict[str, Any]) -> dict[str, Any]:
        if args.get("addressId") not in {a["id"] for a in ADDRESSES}:
            raise ValueError("Invalid addressId")
        query = str(args["query"]).lower()
        products = [
            {"displayName": name, "brand": name.split()[0], "inStock": True, "isAvail": True,
             "productId": f"p_{index}", "parentProductId": f"pp_{index}", "variations": packs}
            for key, entries in CATALOG.items() if key in query
            for index, (name, packs) in enumerate(entries)
        ]
        return {"nextOffset": "", "products": products}

    def _update_cart(self, args: dict[str, Any]) -> dict[str, Any]:
        packs = {p["spinId"]: p for entries in CATALOG.values() for _, group in entries for p in group}
        self.cart = []
        for item in args["items"]:
            pack = packs[item["spinId"]]
            self.cart.append({
                "spinId": item["spinId"], "skuId": item["skuId"], "productId": "p", "itemName": pack["displayName"],
                "quantity": item["quantity"], "isInStockAndAvailable": pack["isInStockAndAvailable"],
                "mrp": pack["price"]["mrp"], "discountedFinalPrice": pack["price"]["offerPrice"],
            })
        self.cart_address = args.get("selectedAddressId")
        return self._get_cart({})

    def _get_cart(self, args: dict[str, Any]) -> dict[str, Any]:
        if not self.cart:
            return {"cartTotalAmount": "₹0", "items": [], "cartAbsent": True, "cartAbsentReason": "Your cart is empty."}
        items = sum(i["discountedFinalPrice"] * i["quantity"] for i in self.cart)
        total = items + self.delivery_fee
        return {
            "selectedAddressDetails": {"id": self.cart_address, "address": "", "area": "", "name": "", "mobile": ""},
            "cartTotalAmount": f"₹{total:.0f}", "items": self.cart,
            "billBreakdown": {
                "lineItems": [{"label": "Item total", "value": f"₹{items:.0f}"}, {"label": "Delivery fee", "value": f"₹{self.delivery_fee:.0f}"}],
                "toPay": {"label": "To pay", "value": f"₹{total:.0f}"},
            },
            "availablePaymentMethods": ["Cash"],
        }

    def _get_orders(self, args: dict[str, Any]) -> dict[str, Any]:
        return {"orders": list(self.orders), "hasMore": False}

    def _checkout(self, args: dict[str, Any]) -> dict[str, Any]:
        order = {"orderId": f"MOCK-{secrets.token_hex(4).upper()}", "status": "CONFIRMED"}
        self.orders.append(order)
        self.cart = []
        return {**order, "paymentMethod": args.get("paymentMethod", "Cash")}


def create_app(mock: MockSwiggy) -> FastAPI:
    app = FastAPI(title="Mock Swiggy Instamart MCP")

    @app.post("/auth/register")
    async def register(request: Request) -> JSONResponse:
        body = await request.json()
        return JSONResponse({"client_id": "mock-client", "redirect_uris": body["redirect_uris"]}, 201)

    @app.get("/auth/authorize")
    async def authorize(redirect_uri: str, state: str, code_challenge: str, client_id: str) -> RedirectResponse:
        # The real server asks for a phone number and OTP here.
        code = secrets.token_urlsafe(16)
        mock.codes[code] = {"challenge": code_challenge, "redirect_uri": redirect_uri}
        return RedirectResponse(f"{redirect_uri}?{urlencode({'code': code, 'state': state})}", 302)

    @app.post("/auth/token")
    async def token(request: Request) -> JSONResponse:
        body = await request.json()
        if body.get("grant_type") == "refresh_token":
            if body.get("refresh_token") not in mock.refresh:
                return JSONResponse({"error": "invalid_grant"}, 400)
            return JSONResponse(mock.issue_tokens())
        saved = mock.codes.pop(body.get("code", ""), None)
        digest = hashlib.sha256(body.get("code_verifier", "").encode()).digest()
        challenge = base64.urlsafe_b64encode(digest).decode().rstrip("=")
        if not saved or saved["challenge"] != challenge or saved["redirect_uri"] != body.get("redirect_uri"):
            return JSONResponse({"error": "invalid_grant"}, 400)
        return JSONResponse(mock.issue_tokens())

    @app.post("/auth/logout")
    async def logout() -> JSONResponse:
        mock.access.clear()
        mock.refresh.clear()
        return JSONResponse({"success": True})

    @app.post("/im")
    async def instamart(request: Request) -> Response:
        if request.headers.get("authorization", "").removeprefix("Bearer ") not in mock.access:
            return JSONResponse({"error": "unauthorized"}, 401)
        message = await request.json()
        method, params = message.get("method"), message.get("params") or {}
        if "id" not in message:
            return Response(status_code=202)

        def reply(result: dict[str, Any]) -> JSONResponse:
            return JSONResponse({"jsonrpc": "2.0", "id": message["id"], "result": result})

        if method == "initialize":
            return reply({
                "protocolVersion": params.get("protocolVersion", "2025-06-18"),
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "mock-swiggy-instamart", "version": "1"},
            })
        if method == "tools/list":
            names = ["get_addresses", "search_products", "update_cart", "get_cart", "get_orders", "checkout"]
            return reply({"tools": [{"name": name, "inputSchema": {"type": "object"}} for name in names]})
        if method != "tools/call":
            return JSONResponse({"jsonrpc": "2.0", "id": message["id"], "error": {"code": -32601, "message": "Unknown method"}})
        if mock.fail_next:
            status = mock.fail_next.pop(0)
            return JSONResponse({"error": "busy"}, status, headers={"Retry-After": "0"})
        try:
            data = mock.tool(params["name"], params.get("arguments") or {})
        except (KeyError, ValueError) as exc:
            failure = {"success": False, "error": {"message": str(exc)}}
            return reply({"content": [{"type": "text", "text": str(exc)}], "structuredContent": failure, "isError": True})
        if params["name"] == "checkout" and mock.lose_checkout_reply:
            return JSONResponse({"error": "gateway timeout"}, 504)
        return reply({"content": [{"type": "text", "text": "ok"}], "structuredContent": {"success": True, "data": data}})

    return app


if __name__ == "__main__":
    import uvicorn

    print("Mock Swiggy Instamart: http://localhost:8001/im (made-up products, no real orders)")
    uvicorn.run(create_app(MockSwiggy()), host="127.0.0.1", port=8001, log_level="warning")
