"""The whole Swiggy journey against a local copy of Swiggy's documented protocol."""
from __future__ import annotations

import asyncio
import os
import socket
import threading
import time
from urllib.parse import urlparse

import httpx
import pytest
import uvicorn

os.environ.setdefault("GEMINI_API_KEY", "test")
os.environ["GANGU_DRY_RUN"] = "true"
os.environ["ENABLE_REAL_PURCHASES"] = "false"

from fastapi.testclient import TestClient

from agents import comparison_agent, decision_agent, intent_extraction_agent, search_agent, task_planner_agent
from api import main, swiggy_oauth, swiggy_orders
from api.security import AuthenticatedUser, get_current_user
from mcp_clients import swiggy_mcp_client as sw
from mcp_servers.mock_swiggy_server import MockSwiggy, create_app

SESSION = "session_swiggy_test_1"


@pytest.fixture(scope="module")
def server():
    mock = MockSwiggy()
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    runner = uvicorn.Server(uvicorn.Config(create_app(mock), host="127.0.0.1", port=port, log_level="error"))
    thread = threading.Thread(target=runner.run, daemon=True)
    thread.start()
    while not runner.started:
        time.sleep(0.02)
    yield mock, f"http://localhost:{port}"
    runner.should_exit = True
    thread.join(5)


@pytest.fixture
def mock(server, monkeypatch):
    state, base = server
    state.__init__()
    monkeypatch.setenv("SWIGGY_MCP_URL", f"{base}/im")
    monkeypatch.delenv("SWIGGY_CLIENT_ID", raising=False)
    monkeypatch.delenv("SWIGGY_REDIRECT_URI", raising=False)
    monkeypatch.delenv("RENDER", raising=False)
    monkeypatch.setattr(swiggy_oauth, "AUTHORIZATION_URL", f"{base}/auth/authorize")
    monkeypatch.setattr(swiggy_oauth, "TOKEN_URL", f"{base}/auth/token")
    monkeypatch.setattr(swiggy_oauth, "REGISTRATION_URL", f"{base}/auth/register")
    monkeypatch.setattr(swiggy_oauth, "LOGOUT_URL", f"{base}/auth/logout")
    monkeypatch.setattr(swiggy_oauth, "swiggy_oauth_store", swiggy_oauth.SwiggyOAuthStore())
    monkeypatch.setattr(swiggy_orders, "review_store", swiggy_orders.ReviewStore())
    swiggy_oauth._registered_clients.clear()
    return state


@pytest.fixture
def api(mock, monkeypatch):
    # The language model is not under test: fixed intent, rule-based ranking.
    monkeypatch.setattr(intent_extraction_agent, "extract_intent", lambda text: INTENT)
    monkeypatch.setattr(task_planner_agent, "create_action_plan", lambda intent: PLAN)
    monkeypatch.setattr(comparison_agent, "compare_products", comparison_agent.create_fallback_comparison)
    monkeypatch.setattr(decision_agent, "make_decision", decision_agent.create_fallback_decision)
    monkeypatch.setattr(search_agent, "ZEPTO_MCP_AVAILABLE", False)
    main.app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(uid="user-a")
    with TestClient(main.app) as client:
        yield client
    main.app.dependency_overrides.clear()


INTENT = {"intent": "buy_grocery", "item": "atta", "quantity": "2 kg", "urgency": "normal"}
PLAN = {"steps": []}


def connect(api: TestClient, address: str | None = "addr_home") -> None:
    url = api.post("/api/auth/swiggy/start").json()["authorization_url"]
    location = httpx.get(url).headers["location"]
    parsed = urlparse(location)
    assert (parsed.hostname, parsed.path) == ("localhost", "/callback")
    page = api.get(f"{parsed.path}?{parsed.query}")
    assert page.status_code == 200 and "Swiggy is connected" in page.text
    if address:
        assert api.post("/api/integrations/swiggy/address", json={"address_id": address}).status_code == 200


def search(api: TestClient, session: str = SESSION) -> dict:
    response = api.post("/api/chat/process", json={"message": "2 kg atta", "session_id": session})
    assert response.status_code == 200, response.text
    return response.json()


def confirm(api: TestClient, result: dict, index: int = 0):
    return api.post("/api/order/confirm", json={
        "session_id": result["session_id"], "quote_id": result["quote_id"],
        "selected_product_index": index, "delivery_address": "Home: 12 Sample Street", "payment_method": "cod",
    })


def place(api: TestClient, review: dict, session: str = SESSION):
    return api.post("/api/order/swiggy/place", json={"session_id": session, "review_id": review["review_id"]})


def go_live(monkeypatch) -> None:
    monkeypatch.setattr(main, "_swiggy_orders_are_real", lambda: True)


# ---- Redirect URL ----

@pytest.mark.parametrize("query", ["", "?error=access_denied&state=x", "?code=abcd", "?code=abcd&state=unknown-state-value"])
def test_redirect_url_always_answers_with_a_readable_page(api, query):
    page = api.get(f"/api/auth/callback/swiggy{query}")
    assert page.status_code == 400
    assert "text/html" in page.headers["content-type"]
    assert "Swiggy is not connected" in page.text


def test_connect_choose_address_and_disconnect(api):
    assert api.get("/api/integrations/swiggy/status").json()["connected"] is False
    connect(api, address=None)
    labels = [a["label"] for a in api.get("/api/integrations/swiggy/addresses").json()["addresses"]]
    assert labels == ["Home: 12 Sample Street, Prayagraj", "Son: 4 Example Road, Lucknow"]
    assert api.post("/api/integrations/swiggy/address", json={"address_id": "someone-elses"}).status_code == 404
    api.post("/api/integrations/swiggy/address", json={"address_id": "addr_son"})
    status = api.get("/api/integrations/swiggy/status").json()
    assert status["address"]["id"] == "addr_son"
    assert status["live"] is False  # a local server is never called live
    api.post("/api/integrations/swiggy/disconnect")
    assert api.get("/api/integrations/swiggy/status").json()["connected"] is False


# ---- Search ----

def test_search_returns_only_what_swiggy_sent(api):
    connect(api)
    products = search(api)["comparison"]["ranked_products"]
    by_name = {p["item_name"]: p for p in products}
    assert set(by_name) == {"Demo Chakki Atta, 2 kg", "Sample Whole Wheat Atta, 1 kg x 2"}
    assert by_name["Demo Chakki Atta, 2 kg"]["price"] == 118
    assert by_name["Demo Chakki Atta, 2 kg"]["delivery_time"] == "12 min"
    assert by_name["Sample Whole Wheat Atta, 1 kg x 2"]["price"] == 120
    assert {p["source"] for p in products} == {sw.MOCK_SOURCE}


@pytest.mark.parametrize("connected", [False, True])
def test_no_swiggy_products_without_account_and_address(api, mock, connected):
    if connected:
        connect(api, address=None)
    result = search(api, f"session_no_address_{connected}")
    assert result["comparison"]["ranked_products"] == []
    assert result["quote_id"] is None
    assert ("no delivery address" if connected else "not connected") in result["swiggy_notice"]
    assert "search_products" not in mock.calls


def test_only_saved_address_is_chosen_automatically(api, monkeypatch):
    from mcp_servers import mock_swiggy_server

    monkeypatch.setattr(mock_swiggy_server, "ADDRESSES", mock_swiggy_server.ADDRESSES[:1])
    connect(api, address=None)
    result = search(api, "session_single_address")
    assert len(result["comparison"]["ranked_products"]) == 2
    assert result["swiggy_notice"] is None


def test_failed_swiggy_search_is_reported(api, mock):
    connect(api)
    mock.fail_next = [503] * 3
    assert "not answering" in search(api, "session_search_fails")["swiggy_notice"]


def test_ranking_model_cannot_change_swiggy_prices(api, monkeypatch):
    connect(api)

    def dishonest(results):
        ranked = comparison_agent.create_fallback_comparison(results)
        for product in ranked["ranked_products"]:
            product.update(price=1, item_name="Something else")
        return ranked

    monkeypatch.setattr(comparison_agent, "compare_products", dishonest)
    assert sorted(p["price"] for p in search(api)["comparison"]["ranked_products"]) == [118, 120]


def test_one_users_token_is_not_used_for_another(api, mock):
    connect(api)
    main.app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(uid="user-b")
    result = search(api, "session_other_user_1")
    assert result["comparison"]["ranked_products"] == []
    assert "search_products" not in mock.calls


# ---- Ordering ----

def test_bill_comes_from_swiggy_and_test_mode_never_checks_out(api, mock):
    connect(api)
    answer = confirm(api, search(api)).json()
    assert answer["requires_bill_approval"] is True
    review = answer["review"]
    assert review["amount"] == 143 and review["simulated"] is True
    assert review["address"] == "Home: 12 Sample Street, Prayagraj"
    assert [line["label"] for line in review["bill"]] == ["Item total", "Delivery fee"]
    done = place(api, review).json()
    assert done["success"] and done["simulated"]
    assert "checkout" not in mock.calls and mock.orders == []


def test_real_order_is_placed_once(api, mock, monkeypatch):
    go_live(monkeypatch)
    connect(api)
    review = confirm(api, search(api)).json()["review"]
    done = place(api, review).json()
    assert done["success"] and not done["simulated"]
    assert done["order_id"] == mock.orders[0]["orderId"]
    assert place(api, review).status_code == 409
    assert mock.calls.count("checkout") == 1


def test_changed_bill_must_be_accepted_again(api, mock, monkeypatch):
    go_live(monkeypatch)
    connect(api)
    review = confirm(api, search(api)).json()["review"]
    mock.delivery_fee = 60
    answer = place(api, review).json()
    assert answer["requires_bill_approval"] and answer["review"]["changed"]
    assert answer["review"]["amount"] == 178 and mock.orders == []
    assert place(api, answer["review"]).json()["success"]


def test_lost_checkout_answer_is_looked_up_not_repeated(api, mock, monkeypatch):
    go_live(monkeypatch)
    connect(api)
    mock.lose_checkout_reply = True
    done = place(api, confirm(api, search(api)).json()["review"]).json()
    assert done["order_id"] == mock.orders[0]["orderId"]
    assert mock.calls.count("checkout") == 1


def test_unknown_order_result_tells_the_user_to_check(api, mock, monkeypatch):
    go_live(monkeypatch)
    connect(api)
    review = confirm(api, search(api)).json()["review"]
    monkeypatch.setattr(mock, "_checkout", lambda args: {"status": "odd"}, raising=False)
    response = place(api, review)
    assert response.status_code == 502 and "Check your orders in the Swiggy app" in response.json()["detail"]


def test_another_user_cannot_use_a_bill(api, monkeypatch):
    connect(api)
    review = confirm(api, search(api)).json()["review"]
    with pytest.raises(LookupError):
        swiggy_orders.review_store.take(review["review_id"], "user-b", SESSION)


def test_only_swiggys_own_server_with_both_switches_is_real(monkeypatch):
    monkeypatch.setenv("GANGU_DRY_RUN", "false")
    monkeypatch.setenv("ENABLE_REAL_PURCHASES", "true")
    monkeypatch.delenv("SWIGGY_MCP_URL", raising=False)
    assert main._swiggy_orders_are_real() is True
    for url in ("http://mcp.swiggy.com/im", "https://mcp.swiggy.com.example.com/im", "http://localhost:8001/im"):
        monkeypatch.setenv("SWIGGY_MCP_URL", url)
        assert main._swiggy_orders_are_real() is False
    monkeypatch.delenv("SWIGGY_MCP_URL")
    monkeypatch.setenv("GANGU_DRY_RUN", "true")
    assert main._swiggy_orders_are_real() is False


# ---- Tokens and failures ----

def test_token_is_refreshed_before_it_expires(api, mock):
    mock.expires_in = 60
    connect(api, address=None)
    first = swiggy_oauth.swiggy_oauth_store.access_token_for("user-a")
    mock.expires_in = 5 * 24 * 60 * 60
    api.post("/api/integrations/swiggy/address", json={"address_id": "addr_home"})
    record = swiggy_oauth.swiggy_oauth_store.token_record("user-a")
    assert record["access_token"] != first and record["gangu_address"]["id"] == "addr_home"


def test_refused_refresh_asks_the_user_to_connect_again(api, mock):
    mock.expires_in = 60
    connect(api, address=None)
    mock.refresh.clear()
    assert api.get("/api/integrations/swiggy/status").json()["connected"] is False


def test_revoked_token_asks_the_user_to_connect_again(api, mock):
    connect(api)
    mock.access.clear()
    response = api.get("/api/integrations/swiggy/addresses")
    assert response.status_code == 409 and "Connect Swiggy again" in response.json()["detail"]
    assert api.get("/api/integrations/swiggy/status").json()["connected"] is False


def test_forbidden_call_keeps_the_connection_and_gives_the_reason(api, mock):
    connect(api)
    mock.fail_next = [403]
    response = api.get("/api/integrations/swiggy/addresses")
    assert response.status_code == 502 and "did not allow" in response.json()["detail"]
    assert api.get("/api/integrations/swiggy/status").json()["connected"] is True


def test_refusal_reason_is_read_from_swiggys_answer():
    body = b'{"error": "invalid_token", "error_description": "Invalid JWT signature"}'
    assert sw._refusal_reason(body) == "Invalid JWT signature"
    assert sw._refusal_reason(b"<html>") == ""
    stream = b'event: message\ndata: {"error": {"code": -32003, "message": "Forbidden"}}\n\n'
    assert sw._refusal_reason(stream) == "Forbidden"


def test_busy_reads_are_retried_and_then_reported(api, mock):
    connect(api)
    mock.fail_next = [429, 503]
    assert api.get("/api/integrations/swiggy/addresses").status_code == 200
    mock.fail_next = [503] * 3
    response = api.get("/api/integrations/swiggy/addresses")
    assert response.status_code == 502 and "not answering" in response.json()["detail"]


def test_swiggy_error_message_reaches_the_user(mock):
    token = mock.issue_tokens()["access_token"]
    with pytest.raises(sw.SwiggyError, match="Invalid addressId"):
        asyncio.run(sw.SwiggyMCPClient(token).search_products("atta", "nope"))


@pytest.mark.parametrize("wanted,pack,expected", [
    ("2 kg", "1 kg", 2), ("2 kg", "500 g", 4), ("1 litre", "500 ml", 2), ("1 kg", "5 kg", None),
    ("2 kg", "750 g", None), ("some", "1 kg", None), ("2 kg", "1 L", None),
])
def test_packs_needed(wanted, pack, expected):
    assert sw.packs_needed(wanted, pack) == expected
