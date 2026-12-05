"""ProfileService: the saved profile (PROF-1, PROF-4), optimistic concurrency."""

import time

from app.core.errors import AppError, NotFound, StaleVersion
from app.core.hashing import content_hash
from app.core.logging import get_logger
from app.db.unit_of_work import UnitOfWorkFactory
from app.domain.auth import AuthUser
from app.domain.cv import CvContent, CvContentIn, Origin
from app.domain.records import ProfileRow
from app.services.cv_diagnostics import cv_counts
from app.truth.copying import as_origin, facts_only
from app.truth.stamper import EditStamper

log = get_logger(__name__)


class ProfileService:
    def __init__(self, uow: UnitOfWorkFactory) -> None:
        self._uow = uow
        self._stamper = EditStamper(Origin.USER)

    async def get(self, user: AuthUser) -> ProfileRow:
        async with self._uow(user.id) as uow:
            profile = await uow.profiles.get(user.id)
        if profile is None:
            raise NotFound("No saved profile yet.", reason="no_profile")
        return profile

    async def save(self, user: AuthUser, incoming: CvContentIn,
                   expected_version: int | None) -> int:
        """expected_version None = create; otherwise update or 409."""
        started = time.monotonic()
        log.info("profile_save_started", entity_id=user.id, user_id=user.id,
                 operation="edit", expected_version=expected_version, **cv_counts(incoming))
        try:
            async with self._uow(user.id) as uow:
                current = await uow.profiles.get(user.id)
                content = self._stamper.stamp_full(incoming, current.content if current else None)
                version = await self._write(uow, user, content, expected_version)
        except Exception as exc:  # noqa: BLE001 - metadata only, preserve original failure
            _log_failure(user, exc, started, "edit")
            raise
        log.info("profile_saved", entity_id=user.id, user_id=user.id, row_version=version,
                 latency_ms=int((time.monotonic() - started) * 1000), **cv_counts(content))
        return version

    async def replace_with(self, user: AuthUser, content: CvContent,
                           expected_version: int | None) -> int:
        """Save to profile (B6): the resume's facts become the user's own. AI wording is
        replaced by the fact it came from (TRUTH-1); user edits are kept as typed."""
        started = time.monotonic()
        log.info("profile_save_started", entity_id=user.id, user_id=user.id,
                 operation="from_resume", expected_version=expected_version, **cv_counts(content))
        try:
            adopted = as_origin(facts_only(content), Origin.USER)
            async with self._uow(user.id) as uow:
                version = await self._write(uow, user, adopted, expected_version)
        except Exception as exc:  # noqa: BLE001 - metadata only, preserve original failure
            _log_failure(user, exc, started, "from_resume")
            raise
        log.info("profile_replaced_from_resume", entity_id=user.id, user_id=user.id,
                 row_version=version, latency_ms=int((time.monotonic() - started) * 1000),
                 **cv_counts(adopted))
        return version

    @staticmethod
    async def _write(uow, user: AuthUser, content: CvContent,
                     expected_version: int | None) -> int:
        chash = content_hash(content)
        if expected_version is None:
            version = await uow.profiles.create(user.id, content, chash)
        else:
            version = await uow.profiles.update(user.id, content, chash, expected_version)
        if version is None:
            raise StaleVersion(reason="profile")
        return version


def _log_failure(user: AuthUser, exc: Exception, started: float, operation: str) -> None:
    log.error("profile_save_failed", entity_id=user.id, user_id=user.id, operation=operation,
              error_code=exc.code if isinstance(exc, AppError) else "internal_error",
              exception_type=type(exc).__name__,
              latency_ms=int((time.monotonic() - started) * 1000))
