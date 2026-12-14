from datetime import datetime, timezone

import httpx
import pytest

from app.services.arxiv_service import fetch_arxiv_papers
from app.services.github_service import fetch_github_projects
from app.services.hf_service import fetch_hf_models

MARK = datetime(2026, 7, 4, tzinfo=timezone.utc)


@pytest.mark.parametrize(("source", "fetch"), [
    ("github", fetch_github_projects),
    ("arxiv", fetch_arxiv_papers),
    ("huggingface", fetch_hf_models),
])
def test_follow_provider_pages_until_previous_watermark_including_ties(source, fetch):
    requests = []

    def handler(req):
        requests.append(req.url)
        turn = len(requests)
        assert turn <= 2
        days = [5, 4] if turn == 1 else [4, 3]
        stamps = [f"2026-07-0{day}T00:00:00Z" for day in days]
        labels = [str(turn * 10 + i) for i in range(2)]
        if source == "github":
            assert req.url.params["page"] == str(turn)
            return httpx.Response(200, json={"items": [
                {"full_name": "x/" + key, "html_url": "https://github.com/x/" + key, "updated_at": ts}
                for key, ts in zip(labels, stamps)
            ]})
        if source == "arxiv":
            assert req.url.params["start"] == str((turn-1)*2)
            xml = "".join(
                f"<entry><id>2607.000{key}</id><title>Paper</title><published>{ts}</published></entry>"
                for key, ts in zip(labels, stamps)
            )
            return httpx.Response(200, text=f'<feed xmlns="http://www.w3.org/2005/Atom">{xml}</feed>')
        if turn == 2:
            assert req.url.params["cursor"] == "next"
        return httpx.Response(
            200,
            headers={"Link": '<https://huggingface.co/api/models?cursor=next>; rel="next"'},
            json=[{"modelId": key, "lastModified": ts} for key, ts in zip(labels, stamps)],
        )

    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        rows = fetch(max_results=2, client=client, since=MARK)

    assert len(requests) == 2
    assert [item["published_at"] for item in rows] == [
        "2026-07-05T00:00:00Z",
        "2026-07-04T00:00:00Z",
        "2026-07-04T00:00:00Z",
    ]


def test_partial_github_search_does_not_advance_progress():
    with httpx.Client(transport=httpx.MockTransport(
        lambda req: httpx.Response(200, json={"incomplete_results": True, "items": []})
    )) as client:
        with pytest.raises(ValueError, match="incomplete"):
            fetch_github_projects(client=client, since=MARK)
