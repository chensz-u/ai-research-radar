from tests.api_test_utils import clear_overrides, make_seeded_client


def test_items_api_filters_by_type_and_paginates():
    client = make_seeded_client()

    response = client.get("/api/items?type=paper&page=1&page_size=5")

    clear_overrides()
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 20
    assert data["page"] == 1
    assert data["page_size"] == 5
    assert len(data["items"]) == 5
    assert all(item["item_type"] == "paper" for item in data["items"])
    assert all(item["data_origin"] == "seed" for item in data["items"])
    assert data["items"][0]["source"]["name"] == "arXiv"
    assert data["items"][0]["insight"]["llm_provider"] == "mock"


def test_items_api_filters_by_tag_and_search_query():
    client = make_seeded_client()

    response = client.get("/api/items?type=paper&tag=Hallucination&q=POPE")

    clear_overrides()
    assert response.status_code == 200
    data = response.json()
    assert data["total"] >= 1
    assert all("Hallucination" in item["insight"]["tags"] for item in data["items"])
    assert any("POPE" in item["title"] for item in data["items"])


def test_item_detail_returns_contract_shape():
    client = make_seeded_client()

    response = client.get("/api/items/paper_001")

    clear_overrides()
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "paper_001"
    assert data["data_origin"] == "seed"
    assert data["source"] == {
        "id": "source_arxiv",
        "name": "arXiv",
        "type": "paper_api",
        "url": "https://arxiv.org",
    }
    assert data["insight"]["one_line_summary"]
    assert isinstance(data["insight"]["key_points"], list)


def test_item_detail_returns_structured_404():
    client = make_seeded_client()

    response = client.get("/api/items/missing")

    clear_overrides()
    assert response.status_code == 404
    assert response.json() == {
        "detail": {
            "code": "ITEM_NOT_FOUND",
            "message": "Item not found",
        }
    }

