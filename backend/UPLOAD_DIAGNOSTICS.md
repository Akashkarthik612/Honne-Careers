# CV upload diagnostics (PROF-2/4)

Follow a request's `correlation_id`, `user_id`, and `upload_id` (the parser's
`entity_id`) through these events:

1. `upload_started`: file byte count; no filename or content.
2. `upload_extracted`: document type, extracted/input character counts, truncation
   flag, and extraction duration. A failure at `stage=extraction` precedes Google.
3. `upload_parser_started` / `agent_model_started`: parser/model call begins.
4. `agent_model_returned`: the provider returned text; character/token counts only.
5. `agent_output_validated` or `agent_output_invalid`: local schema validation.
   Errors include schema field paths, error type, and numeric actual/allowed length.
   For example, `experience[1].bullets`, `too_long`, `actual_length=13`,
   `max_length=12` means Google responded but our second-role bullet cap rejected it.
6. `upload_parser_finished`: validated prefill counts, including bullets per role.
7. `upload_file_stored`: private file storage succeeded.
8. `upload_metadata_saved` / `upload_parsed`: upload database transaction committed.

`upload_failed` names the failing stage, exception class, stable error code, elapsed
time, and whether quota consumption, storage, and upload metadata already committed.
It re-raises the original exception; no new retry or content-dropping fallback is added.

Uploading returns a prefill for review; it does not itself create a saved profile.
The later profile request has its own correlation ID and emits `profile_save_started`
then `profile_saved` / `profile_replaced_from_resume`, or `profile_save_failed`.
Match these by user and time; profile versions and section counts are logged.

No CV text, contact details, filenames, model responses, prompts, exception messages,
or credentials are logged. Unexpected model-generated field names are redacted.
The 12-bullet cap is unchanged; supporting longer lists requires a separate change
across the parser, prefill, CV inputs, and persistence constraints without losing facts.
