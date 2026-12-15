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
The three `*_count_today` counters use the most recent UTC publication date in the database, exposed as `reference_date`. If no item has a publication time the counters are zero and the reference date is the current UTC date. `data_origins` counts items across the whole database. A missing GitHub star count and an unavailable seven-day change are returned as null.

- **Response (200 OK):**
  - Content-Type: `application/json`
  - Matches `DashboardSummary` in [frontend-contract.md](frontend-contract.md).
  ```json
  {
    "reference_date": "2026-07-04",
    "data_origins": { "seed": 50, "collected": 183, "unknown": 0 },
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
        "star_delta_7d": null,
        "language": "TypeScript"
      }
    ],
    "latest_report_id": "report_2026_07_04"
  }
  ```

---

## 3. Items Endpoints

### GET `/api/items`
Query, filter, and paginate tracked items (papers, projects, models, articles). Both list and detail responses include `data_origin`, one of `seed`, `collected` or `unknown`. An item's origin is independent of its summary provider.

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
        "data_origin": "seed",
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
      "version": 1,
      "status": "legacy",
      "source_statuses": {},
      "data_scope": null,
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
Retrieve the report with the latest generation timestamp, including revisions created by backfills.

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

### GET `/api/reports/{report_id}/versions`

Returns all snapshots as a JSON array, newest first, including the current version. An unknown ID returns HTTP 404. See [report dates, coverage and revisions](frontend-contract.md#report-dates-coverage-and-revisions) for `version`, `data_scope`, `status` and `source_statuses`.

### POST `/api/reports/generate`

Generate a report over an inclusive UTC interval. A reversed interval returns HTTP 422. Only items published in the requested period are included. Repeating an unchanged request preserves the existing ID and version.

Before collection, a `preview` can include sample items and older items of unknown origin. Once a run starts or the standalone script stores a collected item, new reports use the `collected` scope. Empty results stay empty. Each version keeps its own scope, including when a collected item replaces a sample at the same URL.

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

## 5. Ingestion

### GET `/api/ingestion/status`

Read source checkpoints and the last 20 runs, newest first. No provider requests are made.

| Field | Meaning |
| --- | --- |
| `sources[]` | One entry per `source` (`arxiv`, `github`, `huggingface`). Each includes `status` (`idle`, `running`, `success`, `failed`), `last_run_id`, `last_success_at`, `watermark` and `error`. Absent timestamps, errors and IDs are null. |
| `runs[]` | Each run has `id`, `trigger` (`manual`, `scheduled`, `retry`), `retry_of`, `started_at`, `finished_at`, `status` (`running`, `success`, `failed`, `partial`) and `results`. |
| `runs[].results[]` | One result per requested source with `source`, `status`, `since`, `created`, `updated`, `skipped_duplicates`, `skipped_invalid` and `error`. Results marked `running` include work awaiting its turn. |

### POST `/api/ingestion/run`

Pass `{}` for all sources or select specific ones. Optional `since` must include a time zone and must not be in the future. It can extend the lower bound to find late records. The incremental query includes records at the last successful watermark to include ties. See [backfill limits and scheduling](../backend/README.md).

```json
{
  "sources": ["arxiv", "github"],
  "since": "2026-07-04T00:00:00Z"
}
```

The request runs synchronously and returns the same structure as the status endpoint. Check `runs[0].status` and its per-source results even for HTTP 200. On a partial failure, successful sources retain their data, checkpoint and affected report revisions. A failed source keeps its previous watermark.

### POST `/api/ingestion/runs/{run_id}/retry`

No body is required. The new run targets only sources whose latest attempt is still a failure in this run, using the original time bounds. This also covers interrupted runs detected on startup. Returns the updated status structure. Both ingestion POST endpoints return HTTP 409 if ingestion is already running. Retrying a superseded or unknown run also returns HTTP 409. Invalid source names or invalid dates return HTTP 422.

## 6. Error Format

Item and report lookup errors use the following format. Ingestion conflicts return a string in `detail`. FastAPI validation errors use an array in `detail`.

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
