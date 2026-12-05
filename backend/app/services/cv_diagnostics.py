"""PROF-2/4: counts only for upload/profile diagnostics; never document content."""

from app.domain.cv import CvContent, CvContentIn
from app.domain.tailoring import PrefillCv


def cv_counts(cv: CvContent | CvContentIn | PrefillCv) -> dict[str, object]:
    return {
        "experience_count": len(cv.experience),
        "project_count": len(cv.projects),
        "education_count": len(cv.education),
        "experience_bullet_counts": [len(item.bullets) for item in cv.experience],
        "project_bullet_counts": [len(item.bullets) for item in cv.projects],
    }
