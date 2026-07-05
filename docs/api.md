# AI Research Radar API Specifications

This document outlines the API endpoints, query parameters, expected JSON response formats, and error handling for the AI Research Radar backend services.

## Base URL
- **Local Development:** `http://localhost:8000`

---

## 1. System Endpoints

### GET `/health`
Check the health status of the backend API.

- **Response (200 OK):**
  ```json
  {
    "status": "ok"
  }
  ```

---

## 2. Dashboard Endpoints

### GET `/api/dashboard/summary`
Get the summary dashboard data, including counts for today, top tags, and hot projects.

- **Response (200 OK):**
  - Content-Type: `application/json`
  - Matches `DashboardSummary` in [frontend-contract.md](frontend-contract.md).
  ```json
  {
    "paper_count_today": 12,
    "project_count_today": 8,
    "model_count_today": 3,
    "total_items": 233,
    "top_tags": [
      { "tag": "VLM", "count": 28 },
      { "tag": "Agent", "count": 24 }
    ],
    "hot_projects": [
      {
        "id": "item_project_001",
        "title": "example/agent-framework",
        "url": "https://github.com/example/agent-framework",
        "stars": 1234,
        "star_delta_7d": 220,
        "language": "TypeScript"
      }
    ],
    "latest_report_id": "report_2026_07_04"
  }
  ```

---

## 3. Items Endpoints

### GET `/api/items`
Query, filter, and paginate tracked items (papers, projects, models, articles).

- **Query Parameters:**
  - `type` (optional): Filter by type. One of `paper` | `project` | `model` | `article`.
  - `tag` (optional): Filter by tag (e.g., `VLM`, `Agent`).
  - `q` (optional): Free-text search in title and summary.
  - `sort` (optional): One of `published_at` | `impact_score` | `maturity_score` | `title`. Default: `published_at`.
  - `order` (optional): One of `asc` | `desc`. Default: `desc`.
  - `page` (optional): 1-indexed page number. Default: `1`.
  - `page_size` (optional): Number of items per page. Default: `20`.

- **Response (200 OK):**
  ```json
  {
    "items": [
      {
        "id": "item_001",
        "item_type": "paper",
        "title": "Vision Language Models Are Blind",
        "url": "https://arxiv.org/abs/2407.06581",
        "external_id": "2407.06581",
        "published_at": "2024-07-08T00:00:00Z",
        "raw_summary": "Original abstract or README excerpt.",
        "language": "en",
        "source": {
          "id": "source_arxiv",
          "name": "arXiv",
          "type": "paper_api",
          "url": "https://arxiv.org"
        },
        "insight": {
          "one_line_summary": "Short source-backed summary.",
          "key_points": ["Point 1", "Point 2", "Point 3"],
          "tags": ["VLM", "Benchmark"],
          "impact_score": 82,
          "maturity_score": 70,
          "risk_notes": ["Evaluation scope is narrow."],
          "target_audience": ["VLM researchers", "Benchmark builders"],
          "llm_provider": "mock",
          "llm_model": "mock-llm",
          "generated_at": "2026-07-04T12:00:00Z"
        }
      }
    ],
    "total": 233,
    "page": 1,
    "page_size": 20
  }
  ```

### GET `/api/items/{item_id}`
Retrieve details of a single tracked item, including its AI insight and source metadata.

- **Response (200 OK):**
  - Content-Type: `application/json`
  - Matches `ItemSummary` in [frontend-contract.md](frontend-contract.md).

- **Response (404 Not Found):**
  ```json
  {
    "detail": {
      "code": "ITEM_NOT_FOUND",
      "message": "Item not found"
    }
  }
  ```

---

## 4. Reports Endpoints

### GET `/api/reports`
Retrieve list of reports (daily, weekly, topic).

- **Response (200 OK):**
  ```json
  [
    {
      "id": "report_2026_07_04",
      "report_type": "daily",
      "title": "AI Research Daily - 2026-07-04",
      "period_start": "2026-07-04",
      "period_end": "2026-07-04",
      "markdown_content": "# AI Research Daily\n\n...",
      "item_ids": ["item_001", "item_002"],
      "created_at": "2026-07-04T12:00:00Z"
    }
  ]
  ```

### GET `/api/reports/latest`
Retrieve the latest daily or weekly report.

- **Response (200 OK):**
  - Matches `ReportSummary` in [frontend-contract.md](frontend-contract.md).

- **Response (404 Not Found):**
  ```json
  {
    "detail": {
      "code": "REPORT_NOT_FOUND",
      "message": "No reports found"
    }
  }
  ```

### GET `/api/reports/{report_id}`
Retrieve details of a specific report.

- **Response (200 OK):**
  - Matches `ReportSummary` in [frontend-contract.md](frontend-contract.md).

- **Response (404 Not Found):**
  ```json
  {
    "detail": {
      "code": "REPORT_NOT_FOUND",
      "message": "Report not found"
    }
  }
  ```

### POST `/api/reports/generate`
Trigger manual report generation for a specified date range.

- **Request Body:**
  ```json
  {
    "report_type": "daily",
    "period_start": "2026-07-04",
    "period_end": "2026-07-04"
  }
  ```

- **Response (201 Created):**
  - Matches `ReportSummary` in [frontend-contract.md](frontend-contract.md).

---

## 5. Error Format

All error responses (4xx, 5xx) follow a standardized structured JSON format:

```json
{
  "detail": {
    "code": "ERROR_CODE",
    "message": "A descriptive error message explaining the failure."
  }
}
```

Common error codes:
- `ITEM_NOT_FOUND`
- `REPORT_NOT_FOUND`
- `INVALID_PARAMS`
- `INTERNAL_ERROR`
