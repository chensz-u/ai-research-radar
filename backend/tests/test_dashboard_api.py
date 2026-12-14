from tests.api_test_utils import clear_overrides, make_seeded_client


def test_dashboard_summary_matches_frontend_contract():
    client = make_seeded_client()

    response = client.get("/api/dashboard/summary")

    clear_overrides()
    assert response.status_code == 200
    data = response.json()
    assert data["paper_count_today"] == 0
    assert data["project_count_today"] == 20
    assert data["model_count_today"] == 10
    assert data["total_items"] == 50
    assert data["reference_date"] == "2026-07-04"
    assert data["data_origins"] == {"seed": 50, "collected": 0, "unknown": 0}
    assert {"tag": "VLM", "count": 5} in data["top_tags"]
    assert data["latest_report_id"] == "report_2026_07_04"
    assert len(data["hot_projects"]) > 0
    hot_project = data["hot_projects"][0]
    assert set(hot_project) == {"id", "title", "url", "stars", "star_delta_7d", "language"}
    assert hot_project["url"].startswith("https://github.com/")
    assert hot_project["stars"] is None
    assert hot_project["star_delta_7d"] is None
