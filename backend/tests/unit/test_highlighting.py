"""TAIL-4: JD emphasis is formatting, never a new skill or changed factual text."""

import pytest

from app.domain.cv import BulletIn, Origin
from app.domain.markup import MalformedMarkup, parse, plain
from app.domain.tailoring import BulletOut, ItemOut, SkillsView, TailorOutput
from app.domain.truth import FactSet, Rule, TruthReport, Violation
from app.render.latex import rich
from app.truth.checker import TruthChecker
from app.truth.copying import fact_text
from app.truth.facts import FactSetBuilder
from app.truth.highlighting import JdHighlighter
from app.truth.merger import keep, propose
from app.truth.stamper import EditStamper
from tests.fixtures import sample_cv


def facts(*skills):
    return FactSet(skills=frozenset(skills), vocabulary=frozenset(), dates=frozenset(),
                   numbers_by_item={"role": frozenset({"38", "50", "70"})})


@pytest.mark.parametrize("jd,text,owned,expected", [
    ("Azure experience required", "Built Azure pipelines with Docker", ("azure", "docker"),
     "Built **Azure** pipelines with Docker"),
    ("Microsoft Azure and Kubernetes", "Ran Azure services on K8s", ("azure", "kubernetes"),
     "Ran **Azure** services on **K8s**"),
    ("AWS required", "Built Azure pipelines", ("azure",), "Built Azure pipelines"),
    ("Azure required", "Built Azure pipelines", (), "Built Azure pipelines"),
    ("Azure required", "Built Docker pipelines", ("azure", "docker"), "Built Docker pipelines"),
    ("GitOps experience", "Built GitOps workflows", ("gitops",), "Built **GitOps** workflows"),
    ("Java required", "Used JavaScript and Java", ("java", "javascript"),
     "Used JavaScript and **Java**"),
    ("Go required", "A go-to-market project", ("go",), "A go-to-market project"),
])
def test_only_owned_jd_skills_already_in_the_bullet_are_highlighted(jd, text, owned, expected):
    result = JdHighlighter(jd, facts(*owned)).bullet(text)
    assert result == expected
    assert plain(result) == plain(text)
    assert len([span for span in parse(result) if span.bold]) <= 3


def test_jd_keyword_takes_priority_over_three_existing_metric_spans():
    text = "Improved Azure services by **38%**, **50%** and **70%**"
    result = JdHighlighter("Azure", facts("azure")).bullet(text)
    assert "**Azure**" in result
    assert plain(result) == plain(text)
    assert len([span for span in parse(result) if span.bold]) == 3


def test_distinct_skills_have_priority_over_repeated_mentions():
    text = "Azure, Azure, Azure with Docker and Python"
    result = JdHighlighter("Azure Docker Python", facts("azure", "docker", "python")).bullet(text)
    assert result == "**Azure**, Azure, Azure with **Docker** and **Python**"


def test_exact_custom_owned_skill_is_valid_bold():
    checker = TruthChecker(facts("gitops"))
    assert Rule.BAD_BOLD not in {
        v.rule for v in checker.check_bullet("role", "role", "Built **GitOps** workflows")}
    assert Rule.BAD_BOLD in {
        v.rule for v in checker.check_bullet("role", "role", "Built **unowned workflows**")}


def test_character_limit_no_nested_bold_and_pdf_rendering():
    highlighter = JdHighlighter("Azure and Docker", facts("azure", "docker"))
    assert highlighter.bullet("Built **Azure** pipelines with Docker") == \
        "Built **Azure** pipelines with **Docker**"
    text = "Azure " + "a" * 594
    assert highlighter.bullet(text) == text
    formatted = highlighter.bullet("Built Azure pipelines")
    assert rich(formatted) == r"Built \textbf{Azure} pipelines"
    with pytest.raises(MalformedMarkup):
        highlighter.bullet("Built **Azure pipelines")


def test_formatting_only_save_preserves_original_facts_and_proposal_metadata():
    original = sample_cv().experience[0].bullets[0]
    ai = keep(propose(original, "Built Azure pipelines"))
    [formatted] = EditStamper()._bullets(
        [BulletIn(id=ai.id, text="Built **Azure** pipelines")], {ai.id: ai})
    assert formatted.origin is Origin.AI
    assert formatted.locked == ai.locked
    assert formatted.tailor_state == ai.tailor_state
    assert fact_text(formatted) == original.text
    [edited] = EditStamper()._bullets(
        [BulletIn(id=ai.id, text="Built new Azure pipelines")], {ai.id: ai})
    assert edited.origin is Origin.USER and edited.locked


def output_for(cv):
    return TailorOutput(
        experience_order=[item.id for item in cv.experience],
        items=[ItemOut(id=item.id, bullets=[BulletOut(id=b.id, text=b.text) for b in item.bullets])
               for item in (*cv.experience, *cv.projects)],
        skills=SkillsView(**{key: [s.name for s in getattr(cv.skills, key)]
                            for key in ("languages", "frameworks", "tools")}),
    )


def test_full_output_preserves_locked_rejected_and_project_bullets_as_appropriate():
    cv = sample_cv()
    first = cv.experience[0]
    first = first.model_copy(update={"bullets": [
        first.bullets[0].model_copy(update={"locked": True}),
        *first.bullets[1:]]})
    cv = cv.model_copy(update={"experience": [first, *cv.experience[1:]]})
    project = cv.projects[0]
    project = project.model_copy(update={"bullets": [project.bullets[0].model_copy(
        update={"text": "Built a PostgreSQL ledger with Java"})]})
    cv = cv.model_copy(update={"projects": [project]})
    output = output_for(cv)
    rejected = "experience[bl].bullets[bl2]"
    report = TruthReport((Violation(rejected, "", Rule.UNKNOWN_NUMBER),))
    built = FactSetBuilder().build([], cv)
    formatted = JdHighlighter("Java SQL PostgreSQL Kafka AWS", built).tailor(cv, output, report)
    before = {b.id: b.text for item in output.items for b in item.bullets}
    after = {b.id: b.text for item in formatted.items for b in item.bullets}
    assert after["nw1"] == before["nw1"]  # user formatting/wording stays locked
    assert after["bl2"] == before["bl2"]  # no formatting can rescue rejected AI output
    assert "**PostgreSQL**" in after["ll1"]  # projects are included in both scopes
    assert all(plain(after[key]) == plain(value) for key, value in before.items())
