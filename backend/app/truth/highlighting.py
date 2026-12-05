"""TAIL-4/TRUTH-1: deterministic emphasis of owned skills that match the JD.

Only formatting changes. Raw AI output must pass truth checks first. Matching JD
skills take priority over other existing emphasis, within the existing 3-span,
4-word and 600-character limits. No model calls, rewriting or new facts.
"""

import re

from app.domain.cv import CvContent
from app.domain.markup import parse, plain
from app.domain.tailoring import TailorOutput
from app.domain.truth import FactSet, TruthReport
from app.truth.checker import MAX_BOLD_SPANS, MAX_BOLD_WORDS
from app.truth.text import mentions, skill_spans, skills_in


class JdHighlighter:
    def __init__(self, jd_text: str, facts: FactSet) -> None:
        self._required = (skills_in(jd_text) & facts.skills) | {
            skill for skill in facts.skills
            if len(skill) > 2 and len(skill.split()) <= MAX_BOLD_WORDS
            and mentions(jd_text, skill)}

    def bullet(self, text: str) -> str:
        spans = parse(text)
        original = plain(text)
        candidates = {(start, end): skill for start, end, skill in skill_spans(original)
                      if skill in self._required}
        # User-named skills outside the shared lexicon still match exact phrases.
        for skill in self._required:
            if len(skill) > 2:
                pattern = rf"(?<![\w+#.]){re.escape(skill)}(?![\w+#]|\.\w)"
                candidates.update({(m.start(), m.end()): skill
                                   for m in re.finditer(pattern, original, re.IGNORECASE)})
        if not candidates:
            return text

        limit = min(MAX_BOLD_SPANS, (600 - len(original)) // 4)
        chosen: list[tuple[int, int]] = []

        def add(start: int, end: int) -> None:
            if (len(chosen) < limit
                    and len(original[start:end].split()) <= MAX_BOLD_WORDS
                    and "*" not in original[start:end]
                    and all(end <= left or start >= right for left, right in chosen)):
                chosen.append((start, end))

        seen: set[str] = set()
        for start, end in sorted(candidates, key=lambda pair: (pair[0], -pair[1])):
            skill = candidates[start, end]
            if skill not in seen:
                previous_count = len(chosen)
                add(start, end)
                if len(chosen) > previous_count:
                    seen.add(skill)
        offset = 0
        for span in spans:
            if span.bold:
                add(offset, offset + len(span.text))
            offset += len(span.text)

        result, offset = [], 0
        for start, end in sorted(chosen):
            result.extend((original[offset:start], "**", original[start:end], "**"))
            offset = end
        result.append(original[offset:])
        return "".join(result)

    def tailor(self, content: CvContent, output: TailorOutput,
               report: TruthReport) -> TailorOutput:
        """Both tailoring scopes include bullets; preserve locked and rejected items."""
        originals = {item.id: item for item in (*content.experience, *content.projects)}
        experience = {item.id for item in content.experience}
        bad = report.violating_paths()
        items = []
        for item in output.items:
            original = originals.get(item.id)
            kind = "experience" if item.id in experience else "projects"
            path = f"{kind}[{item.id}]"
            if original is None or path in bad or f"items[{item.id}]" in bad:
                items.append(item)
                continue
            before = {bullet.id: bullet for bullet in original.bullets}
            bullets = []
            for bullet in item.bullets:
                source = before.get(bullet.id)
                if (source is None or source.locked or f"{path}.bullets[{bullet.id}]" in bad):
                    bullets.append(bullet)
                else:
                    bullets.append(bullet.model_copy(update={"text": self.bullet(bullet.text)}))
            items.append(item.model_copy(update={"bullets": bullets}))
        return output.model_copy(update={"items": items})
