# Frontend-Backend Data Contract

This document defines the exact data structures and TypeScript types shared between the Next.js frontend and the FastAPI backend. Any API response from the backend or mock data used by the frontend must strictly adhere to these interfaces.

## TypeScript Interfaces

The following TypeScript definitions are declared in [types.ts](../frontend/lib/types.ts).

```typescript
export type ItemType = "paper" | "project" | "model" | "article";

export interface SourceSummary {
  id: string;
  name: string;
  type: string;
  url: string | null;
}

export interface AiInsight {
  one_line_summary: string;
  key_points: string[];
  tags: string[];
  impact_score: number | null;
  maturity_score: number | null;
  risk_notes: string[];
  target_audience: string[];
  llm_provider: string;
  llm_model: string;
  generated_at: string;
}

export interface ItemSummary {
  id: string;
  data_origin: "seed" | "collected" | "unknown";
  item_type: ItemType;
  title: string;
  url: string;
  external_id: string | null;
  published_at: string | null;
  raw_summary: string;
  language: string;
  source: SourceSummary;
  insight: AiInsight | null;
}

export interface DashboardSummary {
  reference_date: string;
  data_origins: { seed: number; collected: number; unknown: number };
  paper_count_today: number;
  project_count_today: number;
  model_count_today: number;
  total_items: number;
  top_tags: { tag: string; count: number }[];
  hot_projects: {
    id: string;
    title: string;
    url: string;
    stars: number | null;
    star_delta_7d: number | null;
    language: string | null;
  }[];
  latest_report_id: string | null;
}

export interface ReportSummary {
  id: string;
  version: number;
  status: "ready" | "empty" | "pending" | "partial" | "failed" | "legacy";
  source_statuses: Record<string, "success" | "failed" | "pending">;
  data_scope: "preview" | "collected" | null;
  report_type: "daily" | "weekly" | "topic";
  title: string;
  period_start: string;
  period_end: string;
  markdown_content: string;
  item_ids: string[];
  created_at: string;
}
```

## Report dates, coverage and revisions

`POST /api/reports/generate` accepts a report type and an inclusive UTC date range. A reversed range returns HTTP 422. The service selects up to ten items by publication time, newest first, with ascending item ID as the tie-breaker. Items with unknown publication times or dates outside the period are excluded, including on days with no matches.

The server applies `data_scope` before selecting the top ten. Read this field from the selected edition. An item can keep its ID when collection replaces a sample at the same URL.

| `data_scope` | Eligible items |
| --- | --- |
| `preview` | Local samples and items of unknown origin before the first run or standalone import |
| `collected` | Only items with `data_origin: "collected"`, even after an empty or failed run |
| `null` | Scope was not recorded for this edition, including imported sample reports |

The `source_statuses` keys are `arxiv`, `github` and `huggingface`. A source counts as successful for a period once a check that started after the final UTC day has succeeded. This records collection progress. It cannot establish that a provider returned its entire historical catalog.

| Report status | Items in period | Source checks |
| --- | --- | --- |
| `ready` | At least one | All succeeded |
| `partial` | At least one | At least one pending or failed |
| `empty` | None | All succeeded |
| `pending` | None | At least one pending, none failed |
| `failed` | None | At least one failed |
| `legacy` | As originally stored | Untracked historical or imported report, with `source_statuses: {}` |

`GET /api/reports/{report_id}/versions` returns a `ReportSummary[]` in descending version order, including the current report. Unknown IDs return HTTP 404. Use the pair `(id, version)` to identify one snapshot. Version 1 is the first rendering. An updated selection, rendered content or source coverage creates a new version under the same ID. Repeating a request with unchanged results preserves the version and timestamp. Refresh the report after collection or a retry to pick up any changes.

The dashboard's `latest_report_id` and `GET /api/reports/latest` use the most recent generation time. Backfilling an earlier date can make its revised report the latest one. The existing dashboard `*_count_today` fields count items on the latest publication date in the database. Use the report's own UTC range, item IDs and status for daily reporting.

`reference_date` is the UTC publication date used for the dashboard counts. With no timestamped items it defaults to today's UTC date and the counts are zero. `data_origins` covers the full dataset. A seed record carries `data_origin: "seed"`, a provider record carries `"collected"`, and historical records without a verified source carry `"unknown"`. Stars are nullable. Seven-day changes are unavailable until historical snapshots are recorded.

The [ingestion API](api.md#5-ingestion) exposes checkpoint timestamps, batch outcomes, and source-level retries.

## JSON Examples

### 1. Item Detail (e.g., Paper with AI Insight)
```json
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
```

### 2. Dashboard Summary
```json
{
  "reference_date": "2026-07-04",
  "data_origins": { "seed": 50, "collected": 183, "unknown": 0 },
  "paper_count_today": 12,
  "project_count_today": 8,
  "model_count_today": 3,
  "total_items": 233,
  "top_tags": [
    {"tag": "VLM", "count": 28},
    {"tag": "Agent", "count": 24}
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

### 3. Report Summary
```json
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
```
