"""Metadata-only Gemini diagnostics (PROF-5, guardrails section 4).

Google's messages, metadata and field descriptions may echo input or credentials.
Never log them verbatim. Retain known machine codes and classify known messages
into fixed labels; unknown responses remain explicitly unclassified.
"""

from typing import Any

from google.genai import errors

_STATUSES = frozenset({
    "INVALID_ARGUMENT", "FAILED_PRECONDITION", "UNAUTHENTICATED", "PERMISSION_DENIED",
    "NOT_FOUND", "RESOURCE_EXHAUSTED", "INTERNAL", "UNAVAILABLE", "DEADLINE_EXCEEDED",
    "CANCELLED", "UNKNOWN", "OUT_OF_RANGE", "UNIMPLEMENTED", "DATA_LOSS", "ABORTED",
    "ALREADY_EXISTS",
})
_REASONS = {
    "API_KEY_INVALID": "credential_invalid",
    "API_KEY_EXPIRED": "credential_invalid",
    "API_KEY_NOT_FOUND": "credential_invalid",
    "API_KEY_LEAKED": "credential_blocked",
    "API_KEY_SERVICE_BLOCKED": "credential_restriction",
    "API_KEY_HTTP_REFERRER_BLOCKED": "credential_restriction",
    "API_KEY_IP_ADDRESS_BLOCKED": "credential_restriction",
    "API_KEY_ANDROID_APP_BLOCKED": "credential_restriction",
    "API_KEY_IOS_APP_BLOCKED": "credential_restriction",
    "SERVICE_DISABLED": "api_disabled",
    "BILLING_DISABLED": "billing_configuration",
    "BILLING_NOT_ACTIVE": "billing_configuration",
    "CONSUMER_INVALID": "project_configuration",
    "PROJECT_DELETED": "project_configuration",
    "IAM_PERMISSION_DENIED": "permission_denied",
    # Google error code mapped to a fixed label, not a credential.
    "ACCESS_TOKEN_TYPE_UNSUPPORTED": "credential_type",  # nosec B105
    "RATE_LIMIT_EXCEEDED": "quota_exhausted",
    "QUOTA_EXCEEDED": "quota_exhausted",
}
# Matching is diagnostic only; it never changes retry policy or model configuration.
_MESSAGE_CATEGORIES = (
    ("credential_invalid", ("api key not valid", "api key is invalid", "api_key_invalid")),
    ("credential_blocked", ("reported as leaked", "key has been blocked")),
    ("credential_restriction", ("referer", "referrer", "ip address", "api_key_service_blocked")),
    ("region_restriction", ("user location is not supported", "location is not supported",
                            "not available in your country", "unsupported country")),
    ("billing_configuration", ("billing", "prepay", "paid plan", "paid tier")),
    ("schema_complexity", ("too many states", "too much branching", "schema is too complex",
                           "schema is too large")),
    ("request_validation", ("invalid json payload", "unknown name", "invalid value",
                            "thinking_budget", "thinking budget", "response_json_schema",
                            "response_schema", "function_declarations")),
)
_REQUEST_FIELDS = (
    "response_json_schema", "response_schema", "responseJsonSchema", "responseSchema",
    "thinking_budget", "thinkingBudget", "thinking_level", "thinkingLevel",
    "max_output_tokens", "maxOutputTokens", "function_declarations", "functionDeclarations",
    "tool_config", "toolConfig", "temperature",
)


def api_error_diagnostics(exc: errors.APIError) -> dict[str, Any]:
    """Bounded output from an untrusted SDK error; no raw error strings leave here."""
    body = exc.details if isinstance(exc.details, dict) else {}
    body = body.get("error", body)
    body = body if isinstance(body, dict) else {}
    details = body.get("details", [])
    details = details if isinstance(details, list) else []
    reasons = sorted({d["reason"] for d in details[:20]
                      if isinstance(d, dict) and isinstance(d.get("reason"), str)
                      and d["reason"] in _REASONS})
    message = exc.message[:16000].lower() if isinstance(exc.message, str) else ""
    category = _REASONS[reasons[0]] if reasons else "unknown"
    if not reasons:
        for label, phrases in _MESSAGE_CATEGORIES:
            if any(phrase in message for phrase in phrases):
                category = label
                break
        else:
            category = {
                400: "request_rejected", 401: "authentication", 402: "billing_configuration",
                403: "permission_denied", 404: "model_or_endpoint_not_found",
                429: "quota_exhausted",
            }.get(exc.code, "unknown")
            if 500 <= exc.code <= 599:
                category = "provider_server"
    return {
        "google_status": exc.status if isinstance(exc.status, str) and exc.status in _STATUSES
        else "UNKNOWN",
        "google_reasons": reasons,
        "failure_category": category,
        "request_fields": [field for field in _REQUEST_FIELDS if field.lower() in message],
    }
