"""TAIL-4/TRUTH-1: JD keywords stay bold through tailor, save, Keep and PDF."""

import json

import pytest

from tests.integration.test_tailoring_api import bullet, get, profile_in

pytestmark = pytest.mark.db


async def azure_resume(api):
    headers = api.new_user()
    incoming = profile_in()
    incoming["experience"][0]["bullets"][0]["text"] = "Built Azure pipelines with Docker"
    incoming["skills"]["tools"].append("Azure")
    assert (await api.client.put("/profile", headers=headers,
                                 json={"content": incoming})).status_code == 200
    response = await api.client.post("/resumes", headers=headers,
                                     json={"template": "jake", "mode": "tailored"})
    rid = response.json()["id"]
    response = await api.client.put(f"/resumes/{rid}/jd", headers=headers,
                                    json={"text": "Experience with Microsoft Azure required"})
    assert response.status_code == 200
    return headers, rid


async def test_per_bullet_bolding_and_manual_unbold_preserve_facts_and_pdf(api):
    h, rid = await azure_resume(api)
    api.provider.push({"text": "Built Azure pipelines with Docker"})
    response = await api.client.post(f"/resumes/{rid}/bullets/nw1/tailor", headers=h)
    assert response.status_code == 200, response.text
    assert response.json()["bullet"]["text"] == "Built **Azure** pipelines with Docker"
    version = response.json()["row_version"]
    response = await api.client.post(f"/resumes/{rid}/bullets/nw1/keep", headers=h,
                                     json={"expected_version": version})
    assert response.status_code == 200
    stored = await get(api, h, rid)
    incoming = []
    for item in stored["content"]["experience"]:
        values = [{"id": b["id"], "text": b["text"]} for b in item["bullets"]]
        for value in values:
            if value["id"] == "nw1":
                value["text"] = "Built Azure pipelines with **Docker**"
        incoming.append({**item, "bullets": values})
    response = await api.client.patch(f"/resumes/{rid}", headers=h, json={
        "expected_version": stored["row_version"],
        "change": {"section": "experience", "value": incoming}})
    assert response.status_code == 200, response.text
    changed = bullet(await get(api, h, rid), "nw1")
    assert changed["origin"] == "ai" and changed["tailor_state"] == "kept"
    assert changed["original_text"] == "Built Azure pipelines with Docker"
    assert changed["text"] == "Built Azure pipelines with **Docker**"
    response = await api.client.post(f"/resumes/{rid}/pdf", headers=h)
    assert response.status_code == 200, response.text
    assert r"Built Azure pipelines with \textbf{Docker}" in api.compiler.sources[-1]
    assert len(api.provider.calls) == 1


async def test_full_tailor_highlights_owned_keywords_even_if_model_does_not(api):
    h, rid = await azure_resume(api)

    def unchanged(message):
        data = json.loads(message[message.index("{"):])
        return {"experience_order": [item["id"] for item in data["items"]
                                     if item["kind"] == "experience"],
                "items": [{"id": item["id"], "bullets": [
                    {"id": b["id"], "text": b["text"]} for b in item["bullets"]]}
                    for item in data["items"]], "skills": data["skills"],
                "missing_skills": [], "gaps": []}

    api.provider.push(unchanged)
    response = await api.client.post(f"/resumes/{rid}/tailor", headers=h,
                                     json={"scope": "experience_projects"})
    assert response.status_code == 202, response.text
    stored = await get(api, h, rid)
    assert stored["status"] == "ready"
    assert bullet(stored, "nw1")["text"] == "Built **Azure** pipelines with Docker"
    assert len(api.provider.calls) == 1
