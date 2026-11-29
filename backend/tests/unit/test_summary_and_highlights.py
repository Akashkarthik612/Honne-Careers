import pytest

from app.domain.cv import CvContent, CvContentIn, CvSummary, ResumePatch
from app.domain.markup import plain
from app.domain.tailoring import ParsedCv, ParsedHeader, SkillsView
from app.services.uploads import to_prefill
from app.truth.highlights import highlight, jd_terms
from app.truth.stamper import EditStamper
from tests.fixtures import render, sample_cv


def test_highlight_matches_jd_aliases_and_keeps_supported_metric():
    terms = jd_terms(
        "Need PostgreSQL, Kubernetes and incident management. Ready to go?",
        frozenset({"postgresql", "incident management", "go"}),
    )
    original = "Used Postgres and incident management to cut latency by **38%** and go faster."
    formatted = highlight(original, terms, frozenset({"38"}))
    assert formatted == (
        "Used **Postgres** and **incident management** to cut latency by **38%** and go faster."
    )
    assert plain(formatted) == plain(original)


def test_highlight_removes_unsupported_markup_without_changing_wording():
    terms = jd_terms("Use C++ and Python", frozenset({"python", "c"}))
    assert highlight("Used **C++** and Python.", terms, frozenset()) == "Used C++ and **Python**."


def test_imported_summary_can_be_hidden_without_losing_text():
    parsed = ParsedCv(header=ParsedHeader(), skills=SkillsView())
    summary = to_prefill(parsed.model_copy(update={"summary": "Engineer & mentor."})).summary
    assert summary == CvSummary(text="Engineer & mentor.", enabled=True)
    assert to_prefill(parsed).summary == CvContent().summary

    stamper = EditStamper()
    stored = stamper.stamp_full(CvContentIn(summary=summary), sample_cv())
    patch = ResumePatch.model_validate({
        "expected_version": 1,
        "change": {"section": "summary", "value": {"text": summary.text, "enabled": False}},
    })
    hidden = stamper.apply_patch(stored, patch.change)
    assert hidden.summary == CvSummary(text=summary.text, enabled=False)
    assert stamper.stamp_full(CvContentIn(), hidden).summary == hidden.summary


@pytest.mark.parametrize("template", ["jake", "honne_professional", "customer_success"])
def test_summary_export_respects_the_toggle(template):
    summary = CvSummary(text="Engineer & mentor.", enabled=True)
    cv = sample_cv().model_copy(update={"summary": summary})
    tex = render(cv, template=template)
    assert r"\section{Summary}" in tex
    assert r"Engineer \& mentor." in tex
    hidden = cv.model_copy(update={"summary": summary.model_copy(update={"enabled": False})})
    assert r"\section{Summary}" not in render(hidden, template=template)
