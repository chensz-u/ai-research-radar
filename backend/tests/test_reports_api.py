from tests.api_test_utils import clear_overrides, make_seeded_client


def test_reports_list_and_latest_return_report_contract():
    client = make_seeded_client()

    list_response = client.get("/api/reports")
    latest_response = client.get("/api/reports/latest")

    clear_overrides()
    assert list_response.status_code == 200
    reports = list_response.json()
    assert len(reports) == 1
    assert reports[0]["id"] == "report_2026_07_04"
    assert latest_response.status_code == 200
    latest = latest_response.json()
    assert latest["title"] == "AI Research Daily - 2026-07-04"
    assert latest["markdown_content"].startswith("# AI Research Daily")
    assert latest["item_ids"]


def test_report_detail_and_missing_report():
    client = make_seeded_client()

    found_response = client.get("/api/reports/report_2026_07_04")
    missing_response = client.get("/api/reports/missing")

    clear_overrides()
    assert found_response.status_code == 200
    assert found_response.json()["id"] == "report_2026_07_04"
    assert missing_response.status_code == 404
    assert missing_response.json() == {
        "detail": {
            "code": "REPORT_NOT_FOUND",
            "message": "Report not found",
        }
    }


def test_generate_report_creates_source_backed_markdown_report():
    client = make_seeded_client()

    response = client.post(
        "/api/reports/generate",
        json={
            "report_type": "daily",
            "period_start": "2026-07-04",
            "period_end": "2026-07-04",
        },
    )

    clear_overrides()
    assert response.status_code == 201
    data = response.json()
    assert data["id"] == "report_daily_2026_07_04_2026_07_04"
    assert data["report_type"] == "daily"
    assert data["period_start"] == "2026-07-04"
    assert "## Sources" in data["markdown_content"]
    assert "https://" in data["markdown_content"]
    assert len(data["item_ids"]) > 0
