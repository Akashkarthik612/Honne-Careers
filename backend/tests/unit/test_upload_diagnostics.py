"""PROF-2/4: distinguish model validation from transport/storage, without CV logging."""

import json
from contextlib import asynccontextmanager
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from structlog.testing import capture_logs

from app.agents.providers.fake import FakeProvider
from app.agents.runner import AgentRun
from app.core import context
from app.core.errors import (
    LlmOutputInvalid,
    QuotaExceeded,
    StaleVersion,
    StorageFailed,
    UnreadableUpload,
)
from app.core.logging import _add_context, get_logger
from app.domain.auth import AuthUser
from app.domain.cv import CvContentIn
from app.domain.tailoring import ParsedCv, ParserInput
from app.ingest.extractors import Extracted
from app.services.profiles import ProfileService
from app.services.uploads import UploadService
from tests.unit.test_agents import _runner

PRIVATE = "PRIVATE-CV-TEXT-AND-CONTACT"
TOKEN = "PRIVATE-ACCESS-TOKEN"
USER = AuthUser(uuid4(), "private@example.com", "google", TOKEN)


@pytest.fixture(autouse=True)
def fresh_loggers(monkeypatch):
    for module in ("app.agents.runner", "app.services.uploads", "app.services.profiles"):
        monkeypatch.setattr(f"{module}.log", get_logger(module))
    correlation = context.correlation_id.set("upload-diagnostics-test")
    user = context.user_id.set(str(USER.id))
    yield
    context.correlation_id.reset(correlation)
    context.user_id.reset(user)


def parsed(bullets=1):
    return {"header": {"name": PRIVATE},
            "experience": [{"bullets": []}, {"bullets": [PRIVATE] * bullets}], "skills": {}}


def assert_private(logs):
    output = json.dumps(logs, default=str)
    for secret in (PRIVATE, TOKEN, USER.email):
        assert secret not in output
    assert all(log["correlation_id"] == "upload-diagnostics-test" for log in logs)
    assert all(str(log["user_id"]) == str(USER.id) for log in logs)


@pytest.mark.parametrize("count", [12, 13])
async def test_parser_limit_logs_actual_and_allowed_count_without_cv_text(count):
    fake = FakeProvider()
    fake.push(parsed(count))
    runner, recorder = _runner(fake)
    with capture_logs(processors=[_add_context]) as logs:
        if count == 13:
            with pytest.raises(LlmOutputInvalid):
                await runner.run("cv_parser", ParserInput(text=PRIVATE), ParsedCv,
                                 user_id=USER.id, entity_id=uuid4())
        else:
            result = await runner.run("cv_parser", ParserInput(text=PRIVATE), ParsedCv,
                                      user_id=USER.id, entity_id=uuid4())
            assert len(result.output.experience[1].bullets) == 12
    assert len(fake.calls) == 1
    assert any(log["event"] == "agent_model_returned" for log in logs)
    if count == 13:
        invalid = next(log for log in logs if log["event"] == "agent_output_invalid")
        assert invalid["response_received"] is True
        assert invalid["errors"] == [{"loc": ["experience", 1, "bullets"], "type": "too_long",
                                      "actual_length": 13, "max_length": 12}]
        assert recorder.runs[0].error_code == "llm_output_invalid"
    else:
        assert any(log["event"] == "agent_output_validated" for log in logs)
        assert recorder.runs[0].status == "succeeded"
    assert_private(logs)


async def test_model_generated_extra_field_name_never_enters_validation_logs():
    fake = FakeProvider()
    fake.push({**parsed(), PRIVATE: PRIVATE})
    runner, _ = _runner(fake)
    with capture_logs(processors=[_add_context]) as logs, pytest.raises(LlmOutputInvalid):
        await runner.run("cv_parser", ParserInput(text=PRIVATE), ParsedCv, user_id=USER.id)
    invalid = next(log for log in logs if log["event"] == "agent_output_invalid")
    assert invalid["errors"] == [{"loc": ["<unknown>"], "type": "extra_forbidden"}]
    assert_private(logs)


def upload_service():
    repo = SimpleNamespace(create=AsyncMock())

    @asynccontextmanager
    async def uow(_):
        yield SimpleNamespace(uploads=repo)

    extractor = SimpleNamespace(extract=AsyncMock(return_value=Extracted("pdf", "pdf", PRIVATE)))
    runner = SimpleNamespace(run=AsyncMock(return_value=AgentRun(
        ParsedCv.model_validate(parsed()), uuid4())))
    files, quota = SimpleNamespace(put=AsyncMock()), SimpleNamespace(consume=AsyncMock())
    return (UploadService(uow, extractor, runner, files, quota),
            extractor, runner, files, quota, repo)


async def test_success_records_all_upload_stages_without_filename_or_content():
    service, _, _, _, _, _ = upload_service()
    with capture_logs(processors=[_add_context]) as logs:
        result = await service.upload(USER, PRIVATE + ".pdf", PRIVATE.encode())
    assert [log["event"] for log in logs] == [
        "upload_started", "upload_extracted", "upload_parser_started", "upload_parser_finished",
        "upload_file_stored", "upload_metadata_saved", "upload_parsed"]
    assert all(log["upload_id"] == result.upload_id for log in logs)
    finished = next(log for log in logs if log["event"] == "upload_parser_finished")
    assert finished["experience_bullet_counts"] == [0, 1]
    assert_private(logs)


@pytest.mark.parametrize("stage,error", [
    ("extraction", UnreadableUpload(PRIVATE)),
    ("quota", QuotaExceeded(PRIVATE)),
    ("parser", LlmOutputInvalid(PRIVATE)),
    ("storage", StorageFailed(PRIVATE)),
    ("database", RuntimeError(PRIVATE)),
])
async def test_failure_logs_stage_and_committed_state_without_exception_message(stage, error):
    service, extractor, runner, files, quota, repo = upload_service()
    failing = {"extraction": extractor.extract, "quota": quota.consume, "parser": runner.run,
               "storage": files.put, "database": repo.create}[stage]
    failing.side_effect = error
    with capture_logs(processors=[_add_context]) as logs, pytest.raises(type(error)):
        await service.upload(USER, PRIVATE + ".pdf", PRIVATE.encode())
    failed = logs[-1]
    assert failed["event"] == "upload_failed" and failed["stage"] == stage
    assert failed["file_stored"] is (stage == "database")
    assert failed["metadata_saved"] is False
    assert failed["quota_consumed"] is (stage not in {"extraction", "quota"})
    assert not any(log["event"] == "upload_parsed" for log in logs)
    assert_private(logs)


@pytest.mark.parametrize("operation", ["edit", "from_resume"])
@pytest.mark.parametrize("failure", [False, True])
async def test_profile_save_logs_outcome_without_cv_content(operation, failure):
    repo = SimpleNamespace(get=AsyncMock(return_value=None))

    @asynccontextmanager
    async def uow(_):
        yield SimpleNamespace(profiles=repo)

    service = ProfileService(uow)
    service._write = AsyncMock(return_value=1,
                               side_effect=StaleVersion(PRIVATE) if failure else None)
    incoming = CvContentIn.model_validate({"header": {"name": PRIVATE}})
    from tests.fixtures import sample_cv

    call = (service.save(USER, incoming, None) if operation == "edit" else
            service.replace_with(USER, sample_cv(), None))
    with capture_logs(processors=[_add_context]) as logs:
        if failure:
            with pytest.raises(StaleVersion):
                await call
        else:
            assert await call == 1
    assert logs[0]["event"] == "profile_save_started"
    expected = ("profile_save_failed" if failure else
                "profile_saved" if operation == "edit" else "profile_replaced_from_resume")
    assert logs[-1]["event"] == expected
    if failure:
        assert logs[-1]["error_code"] == "stale_version"
    else:
        assert logs[-1]["row_version"] == 1
    assert_private(logs)
