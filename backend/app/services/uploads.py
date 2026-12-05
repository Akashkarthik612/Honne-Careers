"""UploadService (B6/B8, PROF-2..5): upload or pasted LaTeX -> cv_parser -> pre-fill.

The original file is stored privately (PROF-3); the parsed pre-fill is returned for the
user to review in the wizard (PROF-4) and kept as a fact source for the truth check.
"""

import re
import time
import uuid
from dataclasses import dataclass

from app.agents.runner import AgentRunner
from app.core.errors import AppError
from app.core.logging import get_logger
from app.db.unit_of_work import UnitOfWorkFactory
from app.domain.auth import AuthUser
from app.domain.tailoring import (
    ParsedCv,
    ParserInput,
    PrefillBullet,
    PrefillCv,
    PrefillEducation,
    PrefillExperience,
    PrefillProject,
)
from app.ingest.extractors import Extracted, TextExtractor
from app.policy.limits import DailyAction
from app.policy.quota import QuotaGuard
from app.services.cv_diagnostics import cv_counts
from app.storage.file_store import UPLOAD_EXTENSIONS, upload_path

log = get_logger(__name__)
# The parser has already identified list items. Strip one list prefix without
# touching hyphenated words, date ranges, or negative values.
_LIST_PREFIX = re.compile(r"^\s*(?:[-–—]\s+|[–—•▪●](?=[^\W\d_]|\s)|[•▪●]$)")
_SAFE_NAME = re.compile(r"[^A-Za-z0-9._ -]")


@dataclass(frozen=True, slots=True)
class UploadResult:
    upload_id: uuid.UUID
    filename: str
    prefill: PrefillCv


def _new_id() -> str:
    return uuid.uuid4().hex[:12]


def _bullets(texts: list[str]) -> list[PrefillBullet]:
    cleaned = [" ".join(_LIST_PREFIX.sub("", text, count=1).split()) for text in texts]
    return [PrefillBullet(id=_new_id(), text=text) for text in cleaned if text]


def to_prefill(parsed: ParsedCv) -> PrefillCv:
    """Assigns ids in Python (mechanics, not judgment)."""
    bullets = _bullets
    return PrefillCv(
        header=parsed.header,
        experience=[PrefillExperience(**e.model_dump(exclude={"bullets"}), id=_new_id(),
                                      bullets=bullets(e.bullets)) for e in parsed.experience],
        projects=[PrefillProject(**p.model_dump(exclude={"bullets"}), id=_new_id(),
                                 bullets=bullets(p.bullets)) for p in parsed.projects],
        education=[PrefillEducation(**e.model_dump(), id=_new_id()) for e in parsed.education],
        skills=parsed.skills,
        spoken_languages=parsed.spoken_languages,
    )


class UploadService:
    def __init__(self, uow: UnitOfWorkFactory, extractor: TextExtractor, runner: AgentRunner,
                 files, quota: QuotaGuard) -> None:
        self._uow = uow
        self._extractor = extractor
        self._runner = runner
        self._files = files
        self._quota = quota

    async def upload(self, user: AuthUser, filename: str, data: bytes,
                     source_type: str | None = None) -> UploadResult:
        upload_id = uuid.uuid4()
        started = step_started = time.monotonic()
        stage = "extraction"
        quota_consumed = file_stored = metadata_saved = False
        log.info("upload_started", upload_id=upload_id, user_id=user.id, file_bytes=len(data))
        try:
            extracted = await self._extractor.extract(data, source_type)  # before quota
            log.info("upload_extracted", upload_id=upload_id, source_type=extracted.source_type,
                     extracted_chars=len(extracted.text),
                     parser_input_chars=min(len(extracted.text), 40000),
                     input_truncated=len(extracted.text) > 40000,
                     extraction_ms=int((time.monotonic() - step_started) * 1000))
            stage = "quota"
            async with self._uow(user.id) as uow:
                await self._quota.consume(uow, user.id, DailyAction.UPLOAD)
            quota_consumed = True

            stage = "parser"
            log.info("upload_parser_started", upload_id=upload_id, agent="cv_parser")
            run = await self._runner.run("cv_parser", ParserInput(text=extracted.text[:40000]),
                                         ParsedCv, user_id=user.id, entity_id=upload_id)
            stage = "prefill"
            prefill = to_prefill(run.output)
            log.info("upload_parser_finished", upload_id=upload_id, run_id=run.run_id,
                     **cv_counts(prefill))

            stage = "storage"
            step_started = time.monotonic()
            path = upload_path(user.id, upload_id, extracted.ext)
            await self._files.put(user, path, data, UPLOAD_EXTENSIONS[extracted.ext])
            file_stored = True
            log.info("upload_file_stored", upload_id=upload_id,
                     latency_ms=int((time.monotonic() - step_started) * 1000))

            stage = "database"
            step_started = time.monotonic()
            display_name = _display_name(filename, extracted)
            async with self._uow(user.id) as uow:
                await uow.uploads.create(user.id, upload_id, extracted.source_type, display_name,
                                         path, prefill)
            metadata_saved = True
            log.info("upload_metadata_saved", upload_id=upload_id,
                     latency_ms=int((time.monotonic() - step_started) * 1000))
        except Exception as exc:  # noqa: BLE001 - report safe stage/state, then re-raise
            log.error("upload_failed", upload_id=upload_id, user_id=user.id, stage=stage,
                      error_code=exc.code if isinstance(exc, AppError) else "internal_error",
                      exception_type=type(exc).__name__, quota_consumed=quota_consumed,
                      file_stored=file_stored, metadata_saved=metadata_saved,
                      latency_ms=int((time.monotonic() - started) * 1000))
            raise
        log.info("upload_parsed", upload_id=upload_id, source_type=extracted.source_type,
                 experience=len(prefill.experience), projects=len(prefill.projects),
                 latency_ms=int((time.monotonic() - started) * 1000))
        return UploadResult(upload_id, display_name, prefill)


def _display_name(filename: str, extracted: Extracted) -> str:
    """Shown in the UI only ("Profile: CV_Arjun_2026.pdf"); never part of a storage path."""
    name = _SAFE_NAME.sub("_", (filename or "").split("/")[-1].split("\\")[-1])[:120].strip()
    return name or f"cv.{extracted.ext}"
