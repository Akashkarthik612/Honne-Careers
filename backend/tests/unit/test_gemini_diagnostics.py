"""Real adapter error paths: diagnostics identify failures without logging user data."""

import hashlib
import json
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import httpx
import pytest
from google.genai import errors, types
from structlog.testing import capture_logs

from app.agents.providers.base import LlmPermanentError, LlmTransientError
from app.agents.providers.gemini import GeminiProvider
from app.agents.providers.gemini_diagnostics import api_error_diagnostics
from app.agents.retry import Attempts, RetryingCall
from app.core import context
from app.core.errors import LlmUnavailable
from app.core.logging import _add_context, get_logger
from app.domain.agents import LlmMessage, ToolDecl

KEY = "AQ.private-test-key-never-log"
PRIVATE = "Private CV text and private@example.com"


def api_error(code=400, *, reason=None, message="Request rejected", status="INVALID_ARGUMENT"):
    details = ([{"@type": "type.googleapis.com/google.rpc.ErrorInfo", "reason": reason,
                 "metadata": {"key": KEY, "input": PRIVATE}}] if reason else [])
    return errors.APIError(code, {"error": {
        "code": code, "message": message, "status": status, "details": details,
    }})


def provider_with(monkeypatch, *, failure=None, response=None, key=KEY):
    generate = AsyncMock(side_effect=failure, return_value=response)
    client = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=generate)),
                             vertexai=False)
    monkeypatch.setattr("app.agents.providers.gemini.genai.Client", lambda **kwargs: client)
    return GeminiProvider(key), generate


async def call_json(provider):
    return await provider.generate(system=PRIVATE, user=PRIVATE, schema={"type": "object"},
                                   model="gemini-3.5-flash-lite", temperature=0,
                                   max_output_tokens=8192)


@pytest.mark.parametrize(("failure", "category"), [
    (api_error(reason="API_KEY_INVALID"), "credential_invalid"),
    (api_error(reason="API_KEY_HTTP_REFERRER_BLOCKED"), "credential_restriction"),
    (api_error(reason="API_KEY_IP_ADDRESS_BLOCKED"), "credential_restriction"),
    (api_error(reason="SERVICE_DISABLED"), "api_disabled"),
    (api_error(reason="BILLING_DISABLED"), "billing_configuration"),
    (api_error(message="Your API key was reported as leaked."), "credential_blocked"),
    (api_error(message="User location is not supported for the API use."), "region_restriction"),
    (api_error(message="Schema produces a constraint with too many states."), "schema_complexity"),
    (api_error(message="Invalid value for thinking_budget."), "request_validation"),
    (api_error(), "request_rejected"),
    (api_error(404, status="NOT_FOUND"), "model_or_endpoint_not_found"),
    (api_error(429, status="RESOURCE_EXHAUSTED"), "quota_exhausted"),
    (api_error(503, status="UNAVAILABLE"), "provider_server"),
])
async def test_api_failures_log_safe_diagnostics_and_keep_retry_classification(
        monkeypatch, failure, category):
    provider, generate = provider_with(monkeypatch, failure=failure)
    expected = LlmTransientError if failure.code in {429, 503} else LlmPermanentError
    with capture_logs() as logs, pytest.raises(expected) as raised:
        await call_json(provider)
    [event] = logs
    assert event["event"] == "gemini_request_failed"
    assert event["http_status"] == failure.code
    assert event["google_status"] == failure.status
    assert event["failure_category"] == category
    assert event["credential_fingerprint"] == hashlib.sha256(KEY.encode()).hexdigest()[:12]
    assert event["credential_kind"] == "authorization"
    assert event["api_backend"] == "gemini_developer"
    assert event["request_kind"] == "json"
    assert event["max_output_tokens"] == 8192
    assert event["latency_ms"] >= 0
    assert event["retryable"] == (expected is LlmTransientError)
    assert generate.await_count == 1
    for secret in (PRIVATE, KEY):
        assert secret not in json.dumps(logs)
        assert secret not in str(raised.value)


async def test_chat_and_parser_share_the_diagnostic_path(monkeypatch):
    provider, _ = provider_with(monkeypatch, failure=api_error(
        message=f"Invalid value for thinking_budget: {PRIVATE}"))
    with capture_logs() as logs, pytest.raises(LlmPermanentError):
        await provider.generate_with_tools(
            system=PRIVATE, messages=[LlmMessage(role="user", text=PRIVATE)],
            tools=[ToolDecl("submit_answer", PRIVATE, {"type": "object"})],
            model="gemini-3.8-flash", temperature=0, max_output_tokens=8192,
            thinking_budget=8192)
    [event] = logs
    assert event["request_kind"] == "tools" and event["tool_count"] == 1
    assert event["max_output_tokens"] == 16384 and event["thinking_budget"] == 8192
    assert event["request_fields"] == ["thinking_budget"]
    assert PRIVATE not in json.dumps(logs)


async def test_transport_error_never_logs_url_headers_or_exception_message(monkeypatch):
    failure = httpx.ConnectError(f"Cannot connect: {PRIVATE} key={KEY}")
    provider, _ = provider_with(monkeypatch, failure=failure)
    with capture_logs() as logs, pytest.raises(LlmTransientError):
        await call_json(provider)
    [event] = logs
    assert event["event"] == "gemini_transport_failed"
    assert event["transport_error"] == "ConnectError"
    assert KEY not in json.dumps(logs) and PRIVATE not in json.dumps(logs)


def test_unknown_error_fields_are_not_copied_to_logs():
    failure = api_error(reason=PRIVATE, status=KEY, message=f"{PRIVATE} {KEY}")
    assert api_error_diagnostics(failure) == {
        "google_status": "UNKNOWN", "google_reasons": [],
        "failure_category": "request_rejected", "request_fields": [],
    }


@pytest.mark.parametrize("body", [None, [], {"error": None}, {"error": {"details": None}},
                                 {"error": {"details": [None, [], {"reason": []}]}}])
def test_missing_or_malformed_details_do_not_hide_the_original_failure(body):
    diagnostics = api_error_diagnostics(errors.APIError(400, body))
    assert diagnostics["failure_category"] == "request_rejected"
    assert diagnostics["google_reasons"] == []


async def test_known_google_reason_reaches_entity_log_and_error_stays_user_safe(monkeypatch):
    # Earlier API tests may have cached the runner\'s production logging processors.
    monkeypatch.setattr("app.agents.retry.log", get_logger("app.agents.retry"))
    provider, generate = provider_with(monkeypatch, failure=api_error(reason="API_KEY_INVALID"))
    entity = uuid4()
    correlation_token = context.correlation_id.set("diagnostic-request")
    user_token = context.user_id.set("diagnostic-user")
    try:
        with capture_logs(processors=[_add_context]) as logs, pytest.raises(LlmUnavailable) as exc:
            await RetryingCall(0.001)(
                lambda: call_json(provider), timeout_s=1, max_retries=2,
                attempts=Attempts(), agent="cv_parser", entity_id=entity)
    finally:
        context.correlation_id.reset(correlation_token)
        context.user_id.reset(user_token)
    assert [row["event"] for row in logs] == ["gemini_request_failed", "agent_call_rejected"]
    assert all(row["correlation_id"] == "diagnostic-request" for row in logs)
    assert all(row["user_id"] == "diagnostic-user" for row in logs)
    assert logs[1]["entity_id"] == entity
    assert "API_KEY_INVALID" in logs[1]["cause"]
    assert exc.value.message == "Couldn't reach the AI, try again."
    assert generate.await_count == 1


async def test_success_does_not_log_the_reply_or_credentials(monkeypatch):
    provider, _ = provider_with(monkeypatch, response=types.GenerateContentResponse(
        candidates=[types.Candidate(content=types.Content(parts=[types.Part(text='{"ok":true}')]))]))
    with capture_logs() as logs:
        result = await call_json(provider)
    assert result.text == '{"ok":true}' and logs == []


async def test_accidental_quotes_and_spaces_are_flagged_without_exposing_key(monkeypatch):
    key = f' "{KEY}" '
    provider, _ = provider_with(monkeypatch, failure=api_error(), key=key)
    with capture_logs() as logs, pytest.raises(LlmPermanentError):
        await call_json(provider)
    assert logs[0]["credential_outer_whitespace"] is True
    assert logs[0]["credential_outer_quotes"] is True
    assert KEY not in json.dumps(logs)
