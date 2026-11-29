"""Add JD highlights without changing the text or inventing facts."""

import re

from app.domain.cv import MAX_BULLET_LENGTH
from app.domain.markup import MalformedMarkup, parse, plain
from app.truth.checker import MAX_BOLD_SPANS, MAX_BOLD_WORDS
from app.truth.lexicon import CASE_SENSITIVE, canonical_map
from app.truth.text import norm_skill, numbers_in

_ALIASES = canonical_map()


def jd_terms(jd: str, skills: frozenset[str]) -> re.Pattern[str] | None:
    def pattern(terms):
        choices = "|".join(re.escape(term) if term in CASE_SENSITIVE else
                           "(?i:" + re.escape(term) + ")"
                           for term in sorted(terms, key=lambda term: (-len(term), term)))
        return re.compile(rf"(?<![\w+#.])(?:{choices})(?![\w+#]|\.\w)")

    case_sensitive = {term.lower(): term for term in CASE_SENSITIVE}
    terms = {case_sensitive.get(term, term) for term in skills}
    terms.update(alias for alias, name in _ALIASES.items() if name in skills)
    terms = {term for term in terms if term and len(term.split()) <= MAX_BOLD_WORDS}
    if not terms:
        return None
    found = {norm_skill(match.group()) for match in pattern(terms).finditer(jd)}
    relevant = {term for term in terms if norm_skill(term) in found}
    return pattern(relevant) if relevant else None


def highlight(text: str, terms: re.Pattern[str] | None, metrics: frozenset[str]) -> str:
    source = plain(text)
    if not source.strip():
        return text
    spans = []
    seen = set()
    if terms:
        for match in terms.finditer(source):
            key = norm_skill(match.group())
            if key not in seen:
                spans.append(match.span())
                seen.add(key)
            if len(spans) == MAX_BOLD_SPANS:
                break

    # Retain a model-highlighted metric if the existing truth rules allow it.
    try:
        parts = parse(text)
    except MalformedMarkup:
        parts = []
    offset = 0
    for part in parts:
        end = offset + len(part.text)
        if (len(spans) < MAX_BOLD_SPANS and part.bold
                and len(part.text.split()) <= MAX_BOLD_WORDS
                and numbers_in(part.text) & metrics
                and not any(start < end and stop > offset for start, stop in spans)):
            spans.append((offset, end))
        offset = end
    usable = max(0, (MAX_BULLET_LENGTH - len(source)) // 4)
    for start, end in sorted(spans[:usable], reverse=True):
        source = source[:start] + "**" + source[start:end] + "**" + source[end:]
    return source
