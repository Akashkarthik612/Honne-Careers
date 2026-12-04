# Diagnosing AI failures on Render

CV parsing and chat both send requests through `app/agents/providers/gemini.py`.
Google HTTP errors previously became only `gemini status 400`, so existing logs
cannot establish why the rejected requests failed. A successful backend deployment
or `/health` response does not verify Gemini access.

After deploying the diagnostic change, reproduce one failed CV upload or chat
message. In **honne-careers-api > Logs**, search for `gemini_request_failed`, then
use its `correlation_id` to find the associated `agent_call_rejected` event. The
latter includes the agent and entity ID. No debug setting is required.

| Field | What it establishes |
| --- | --- |
| `http_status`, `google_status`, `google_reasons` | HTTP code and recognized Google machine codes |
| `failure_category` | Diagnostic classification; message-based labels are clues, not proof |
| `request_fields` | Known request parameter names mentioned in Google's message |
| `model`, `request_kind`, `tool_count` | Which model and JSON/tool request failed |
| `max_output_tokens`, `thinking_budget` | Effective writing/thinking configuration |
| `api_backend` | Whether the SDK selected Gemini Developer API or Vertex |
| `credential_fingerprint` | First 12 hex characters of the SHA-256 of the exact active key; compare environments without sharing keys |
| `credential_kind`, `credential_outer_whitespace`, `credential_outer_quotes` | Key type and possible copy/paste errors; these flags do not modify the credential |
| `latency_ms`, `retryable` | Duration and the existing retry policy's classification |

| Category / evidence | Investigate |
| --- | --- |
| `credential_invalid` / `API_KEY_INVALID` | Active Render key, accidental quotes/spaces, revoked or expired key |
| `credential_restriction` | Google key API restrictions, website referrers, or permitted server IPs |
| `credential_blocked` | Google's key block/leak status |
| `api_disabled`, `project_configuration`, `permission_denied` | API enablement, associated project and permissions |
| `billing_configuration` | Billing/credits on the key's associated project |
| `region_restriction` | Whether Google accepts the server's request location |
| `schema_complexity`, `request_validation` | App request schema/parameters and model compatibility |
| `model_or_endpoint_not_found` | Model ID, endpoint and project access |
| `quota_exhausted` | Google's rate limits and quotas |
| `provider_server` | Google's 5xx response; does not by itself establish the underlying cause |
| `request_rejected`, `unknown` | Insufficient recognized evidence; do not guess or change unrelated OAuth settings |

`gemini_transport_failed` means no successful API response was obtained: inspect
the exception type (for example, `ConnectError` or `ReadTimeout`) and connectivity.
The existing runner also records timeouts and bounded retries.

Raw Google error messages, arbitrary detail metadata, HTTP headers, request URLs,
prompts, model replies, API keys, CVs and chat text are deliberately excluded.
Only allowlisted machine codes and fixed diagnostic labels are retained. A novel
Google error can therefore remain unclassified until a safe rule is added.
The public API error message remains unchanged; diagnostics are server-side only.

The logging change makes no additional external calls and changes no models,
credentials, request parameters or retry policy. Existing failure events gain
diagnostic context; successful responses do not produce extra content logs.
