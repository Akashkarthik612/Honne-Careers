from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app.core.errors import QuotaExceeded
from app.policy.limits import DailyAction, PlanLimits, TotalLimit
from app.policy.quota import QuotaGuard


@pytest.mark.asyncio
@pytest.mark.parametrize(('daily', 'monthly', 'blocked'),
                         [(19, 299, False), (20, 100, True), (0, 300, True)])
async def test_cv_quota_boundaries(daily, monthly, blocked):
    limits = PlanLimits(daily={action: 20 for action in DailyAction},
                        total={TotalLimit.CUSTOM_AGENTS: 2})
    policy = SimpleNamespace(needs_account_plan=False, limits_for=lambda _: limits)
    usage = SimpleNamespace(lock=AsyncMock(), count_period=AsyncMock(side_effect=[daily, monthly]))
    resumes = SimpleNamespace(active_tailoring_count=AsyncMock(return_value=0))
    guard = QuotaGuard(policy)
    if blocked:
        with pytest.raises(QuotaExceeded):
            await guard.check_cv_slot(SimpleNamespace(usage=usage, resumes=resumes), uuid4(), 60)
    else:
        await guard.check_cv_slot(SimpleNamespace(usage=usage, resumes=resumes), uuid4(), 60)
