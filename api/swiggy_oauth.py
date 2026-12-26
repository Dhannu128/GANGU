"""Swiggy OAuth 2.1/PKCE: connect, refresh and disconnect one user's account.

Reference: https://mcp.swiggy.com/builders/docs/start/authenticate/
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import json
import logging
import os
import secrets
import threading
import time
from dataclasses import dataclass
from typing import Any, Optional
from urllib.parse import urlencode, urlparse

import httpx
from fastapi import HTTPException
from cryptography.fernet import Fernet, InvalidToken
from pymongo import MongoClient


logger = logging.getLogger("uvicorn.error.swiggy")

AUTHORIZATION_URL = os.getenv("SWIGGY_AUTHORIZATION_URL", "https://mcp.swiggy.com/auth/authorize")
TOKEN_URL = os.getenv("SWIGGY_TOKEN_URL", "https://mcp.swiggy.com/auth/token")
REGISTRATION_URL = os.getenv("SWIGGY_REGISTRATION_URL", "https://mcp.swiggy.com/auth/register")
LOGOUT_URL = os.getenv("SWIGGY_LOGOUT_URL", "https://mcp.swiggy.com/auth/logout")

# Every scope Swiggy documents. It answers 403 when the granted scope is too narrow.
SCOPES = "mcp:tools mcp:resources mcp:prompts"

# Swiggy documents a 5-day access token; used only if expires_in is missing.
DEFAULT_TOKEN_SECONDS = 5 * 24 * 60 * 60
REFRESH_EARLY_SECONDS = 60 * 60


@dataclass(frozen=True)
class PendingAuthorization:
    user_id: str
    verifier: str
    expires_at: float
    client_id: str = ""


class SwiggyOAuthStore:
    def __init__(self, state_ttl_seconds: int = 10 * 60) -> None:
        self._state_ttl_seconds = state_ttl_seconds
        self._states: dict[str, PendingAuthorization] = {}
        self._tokens: dict[str, dict[str, Any]] = {}
        self._lock = threading.Lock()

    def create_state(self, user_id: str, client_id: str = "") -> tuple[str, str]:
        state = secrets.token_urlsafe(32)
        verifier = secrets.token_urlsafe(64)
        with self._lock:
            self._purge_locked()
            self._states[state] = PendingAuthorization(
                user_id=user_id,
                verifier=verifier,
                expires_at=time.time() + self._state_ttl_seconds,
                client_id=client_id,
            )
        return state, verifier

    def consume_state(self, state: str) -> PendingAuthorization:
        with self._lock:
            self._purge_locked()
            pending = self._states.pop(state, None)
        if pending is None:
            raise ValueError("OAuth state is invalid or expired")
        return pending

    def save_token(self, user_id: str, token_response: dict[str, Any]) -> None:
        token = token_response.get("access_token")
        if not token:
            raise ValueError("Swiggy token response did not contain an access token")
        stored = dict(token_response)
        stored["stored_at"] = time.time()
        with self._lock:
            self._tokens[user_id] = stored

    def access_token_for(self, user_id: str) -> Optional[str]:
        with self._lock:
            record = self._tokens.get(user_id)
            return str(record["access_token"]) if record and record.get("access_token") else None

    def token_record(self, user_id: str) -> Optional[dict[str, Any]]:
        with self._lock:
            record = self._tokens.get(user_id)
            return dict(record) if record else None

    def delete_token(self, user_id: str) -> None:
        with self._lock:
            self._tokens.pop(user_id, None)

    def _purge_locked(self) -> None:
        now = time.time()
        for state in [key for key, value in self._states.items() if value.expires_at < now]:
            self._states.pop(state, None)


class MongoSwiggyOAuthStore:
    """Multi-worker OAuth state with encrypted-at-rest token storage."""

    def __init__(self, mongo_uri: str, database_name: str, encryption_key: str) -> None:
        if not encryption_key:
            raise RuntimeError(
                "SWIGGY_TOKEN_ENCRYPTION_KEY is required for MongoDB OAuth storage"
            )
        try:
            self._cipher = Fernet(encryption_key.encode("ascii"))
        except (ValueError, TypeError) as exc:
            raise RuntimeError("SWIGGY_TOKEN_ENCRYPTION_KEY must be a valid Fernet key") from exc
        database = MongoClient(mongo_uri, serverSelectionTimeoutMS=5000)[database_name]
        self._states = database.swiggy_oauth_states
        self._tokens = database.swiggy_oauth_tokens
        self._states.create_index("expires_at")

    def create_state(self, user_id: str, client_id: str = "") -> tuple[str, str]:
        state = secrets.token_urlsafe(32)
        verifier = secrets.token_urlsafe(64)
        self._states.insert_one(
            {
                "_id": state,
                "user_id": user_id,
                "verifier": verifier,
                "expires_at": time.time() + 10 * 60,
                "client_id": client_id,
            }
        )
        return state, verifier

    def consume_state(self, state: str) -> PendingAuthorization:
        pending = self._states.find_one_and_delete(
            {"_id": state, "expires_at": {"$gte": time.time()}}
        )
        if pending is None:
            raise ValueError("OAuth state is invalid or expired")
        return PendingAuthorization(
            user_id=str(pending["user_id"]),
            verifier=str(pending["verifier"]),
            expires_at=float(pending["expires_at"]),
            client_id=str(pending.get("client_id") or ""),
        )

    def save_token(self, user_id: str, token_response: dict[str, Any]) -> None:
        if not token_response.get("access_token"):
            raise ValueError("Swiggy token response did not contain an access token")
        payload = json.dumps(token_response).encode("utf-8")
        self._tokens.update_one(
            {"_id": user_id},
            {
                "$set": {
                    "encrypted_token": self._cipher.encrypt(payload).decode("ascii"),
                    "stored_at": time.time(),
                }
            },
            upsert=True,
        )

    def access_token_for(self, user_id: str) -> Optional[str]:
        record = self.token_record(user_id)
        token = record.get("access_token") if record else None
        return str(token) if token else None

    def token_record(self, user_id: str) -> Optional[dict[str, Any]]:
        record = self._tokens.find_one({"_id": user_id}, {"encrypted_token": 1})
        if not record:
            return None
        try:
            payload = self._cipher.decrypt(record["encrypted_token"].encode("ascii"))
            token_response = json.loads(payload)
        except (InvalidToken, ValueError, TypeError, json.JSONDecodeError) as exc:
            raise RuntimeError("Stored Swiggy token could not be decrypted") from exc
        return token_response

    def delete_token(self, user_id: str) -> None:
        self._tokens.delete_one({"_id": user_id})


def create_oauth_store() -> SwiggyOAuthStore | MongoSwiggyOAuthStore:
    backend = os.getenv("GANGU_STATE_BACKEND", "memory").strip().lower()
    if backend == "memory":
        return SwiggyOAuthStore()
    if backend == "mongodb":
        mongo_uri = os.getenv("MONGODB_URI", "").strip()
        if not mongo_uri:
            raise RuntimeError("MONGODB_URI is required when GANGU_STATE_BACKEND=mongodb")
        return MongoSwiggyOAuthStore(
            mongo_uri,
            os.getenv("MONGODB_DATABASE", "gangu"),
            os.getenv("SWIGGY_TOKEN_ENCRYPTION_KEY", ""),
        )
    raise RuntimeError(f"Unsupported GANGU_STATE_BACKEND: {backend}")


swiggy_oauth_store = create_oauth_store()


_registered_clients: dict[str, str] = {}
_refresh_locks: dict[str, asyncio.Lock] = {}


def redirect_uri() -> str:
    """The exact callback Swiggy sends the user back to.

    Deployed servers must set the approved HTTPS address. On a laptop the default is
    http://localhost/callback, which Swiggy allows for everyone without approval:
    https://github.com/Swiggy/swiggy-mcp-server-manifest#supported-oauth-redirect-uris
    """
    uri = os.getenv("SWIGGY_REDIRECT_URI", "").strip()
    if not uri and not os.getenv("RENDER"):
        uri = f"http://localhost:{os.getenv('PORT', '8000')}/callback"
    parsed = urlparse(uri)
    local = parsed.scheme == "http" and parsed.hostname == "localhost"
    if not parsed.netloc or not (parsed.scheme == "https" or local):
        raise HTTPException(
            status_code=503,
            detail="Swiggy OAuth requires an HTTPS (or http://localhost) SWIGGY_REDIRECT_URI",
        )
    return uri


def is_configured() -> bool:
    try:
        redirect_uri()
    except HTTPException:
        return False
    return True


async def _client_id(callback: str) -> str:
    """Use the issued client ID, or register one as RFC 7591 describes."""
    configured = os.getenv("SWIGGY_CLIENT_ID", "").strip()
    if configured:
        return configured
    if callback in _registered_clients:
        return _registered_clients[callback]
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                REGISTRATION_URL,
                json={
                    "client_name": "GANGU",
                    "redirect_uris": [callback],
                    "grant_types": ["authorization_code", "refresh_token"],
                    "response_types": ["code"],
                    "token_endpoint_auth_method": "none",
                    "scope": SCOPES,
                },
            )
            response.raise_for_status()
            client_id = str(response.json()["client_id"])
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="Swiggy did not register GANGU") from exc
    _registered_clients[callback] = client_id
    return client_id


async def create_authorization_url(user_id: str) -> str:
    callback = redirect_uri()
    client_id = await _client_id(callback)
    state, verifier = swiggy_oauth_store.create_state(user_id, client_id)
    challenge = base64.urlsafe_b64encode(
        hashlib.sha256(verifier.encode("ascii")).digest()
    ).decode("ascii").rstrip("=")
    parameters = {
        "response_type": "code",
        "client_id": client_id,
        "redirect_uri": callback,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "state": state,
        "scope": SCOPES,
    }
    return f"{AUTHORIZATION_URL}?{urlencode(parameters)}"


def _with_expiry(token_response: dict[str, Any], client_id: str) -> dict[str, Any]:
    try:
        lifetime = float(token_response.get("expires_in") or DEFAULT_TOKEN_SECONDS)
    except (TypeError, ValueError):
        lifetime = DEFAULT_TOKEN_SECONDS
    return {**token_response, "client_id": client_id, "expires_at": time.time() + lifetime}


async def exchange_callback(code: str, state: str) -> str:
    callback = redirect_uri()
    try:
        pending = swiggy_oauth_store.consume_state(state)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                TOKEN_URL,
                json={
                    "grant_type": "authorization_code",
                    "code": code,
                    "code_verifier": pending.verifier,
                    "redirect_uri": callback,
                    "client_id": pending.client_id,
                },
            )
            response.raise_for_status()
            token_response = response.json()
        swiggy_oauth_store.save_token(
            pending.user_id, _with_expiry(token_response, pending.client_id)
        )
        logger.info("Swiggy connected, scopes granted: %s", token_response.get("scope") or "not stated")
        return pending.user_id
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(status_code=502, detail="Swiggy token exchange failed") from exc


async def valid_token_record(user_id: str) -> Optional[dict[str, Any]]:
    """The user's token, refreshed when it is close to expiry. None means connect again."""
    record = swiggy_oauth_store.token_record(user_id)
    if not record or record.get("expires_at", 0) - time.time() > REFRESH_EARLY_SECONDS:
        return record
    # Refresh tokens rotate, so two requests must never spend the same one.
    async with _refresh_locks.setdefault(user_id, asyncio.Lock()):
        record = swiggy_oauth_store.token_record(user_id)
        if not record or record.get("expires_at", 0) - time.time() > REFRESH_EARLY_SECONDS:
            return record
        still_valid = record.get("expires_at", 0) > time.time()
        refresh_token = record.get("refresh_token")
        if not refresh_token:
            return record if still_valid else None
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                response = await client.post(
                    TOKEN_URL,
                    json={
                        "grant_type": "refresh_token",
                        "refresh_token": refresh_token,
                        "client_id": record.get("client_id", ""),
                    },
                )
            if response.status_code in (400, 401, 419):
                swiggy_oauth_store.delete_token(user_id)
                return None
            response.raise_for_status()
            renewed = {**record, **response.json()}
            if "expires_in" not in response.json():
                renewed.pop("expires_in", None)
            swiggy_oauth_store.save_token(
                user_id, _with_expiry(renewed, str(record.get("client_id", "")))
            )
        except (httpx.HTTPError, ValueError):
            return record if still_valid else None
        return swiggy_oauth_store.token_record(user_id)


def select_address(user_id: str, address_id: str, label: str) -> None:
    record = swiggy_oauth_store.token_record(user_id)
    if record is None:
        raise LookupError("Swiggy is not connected")
    swiggy_oauth_store.save_token(
        user_id, {**record, "gangu_address": {"id": address_id, "label": label}}
    )


async def disconnect(user_id: str) -> None:
    """Forget the token here first, then ask Swiggy to end the session."""
    token = swiggy_oauth_store.access_token_for(user_id)
    swiggy_oauth_store.delete_token(user_id)
    if token:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                await client.post(LOGOUT_URL, headers={"Authorization": f"Bearer {token}"})
        except httpx.HTTPError:
            pass
