# AI Research Radar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a source-backed AI research monitoring dashboard that tracks papers, GitHub projects, model releases, and weekly research trends.

**Architecture:** Use a monorepo with a FastAPI backend and a Next.js frontend. The backend owns data ingestion, PostgreSQL persistence, LLM summarization, report generation, and REST APIs; the frontend owns dashboards, search/filter UX, detail pages, and report rendering. The first release uses seed data plus real arXiv/GitHub ingestion, then adds LLM summaries behind a provider interface.

**Tech Stack:** Python 3.11, FastAPI, SQLAlchemy, Alembic, PostgreSQL, Redis, APScheduler, pytest, Next.js, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, Recharts, Docker Compose.

---

## 0. Scope And Delivery Standard

### MVP Definition

The MVP is complete when these behaviors work locally:

- `docker compose up` starts PostgreSQL, Redis, backend, and frontend.
- Backend exposes OpenAPI at `http://localhost:8000/docs`.
- Frontend opens at `http://localhost:3000`.
- Dashboard shows counts, top tags, hot projects, and latest report.
- Papers page shows at least 20 records.
- Projects page shows at least 20 records.
- Models page shows at least 10 records.
- Reports page shows at least 1 generated Markdown report.
- Detail page shows source-backed AI insight for one item.
- Every AI insight links back to its source URL.

### Development Rule

Do not let frontend and backend invent fields separately. The backend OpenAPI schema is the contract. Frontend may use mock data, but mock data must match the backend response shape.

---

## 1. Repository Structure

Create this structure:

```text
ai-research-radar/
  README.md
  docker-compose.yml
  .env.example
  .gitignore
  backend/
    pyproject.toml
    alembic.ini
    app/
      main.py
      api/
        __init__.py
        routes_dashboard.py
        routes_items.py
        routes_reports.py
      core/
        __init__.py
        config.py
        logging.py
      db/
        __init__.py
        base.py
        session.py
      models/
        __init__.py
        source.py
        item.py
        ai_insight.py
        report.py
        tag.py
      schemas/
        __init__.py
        dashboard.py
        item.py
        report.py
      services/
        __init__.py
        arxiv_service.py
        github_service.py
        hf_service.py
        llm_provider.py
        insight_service.py
        report_service.py
      workers/
        __init__.py
        scheduler.py
      tests/
        test_health.py
        test_items_api.py
        test_report_service.py
    migrations/
  frontend/
    package.json
    next.config.ts
    tsconfig.json
    app/
      layout.tsx
      page.tsx
      papers/page.tsx
      projects/page.tsx
      models/page.tsx
      reports/page.tsx
      items/[id]/page.tsx
    components/
      dashboard/
      items/
      reports/
      layout/
    lib/
      api.ts
      mock-data.ts
      types.ts
    public/
  docs/
    api.md
    product-spec.md
    technical-design.md
    screenshots/
  data/
    seed/
      papers.json
      projects.json
      models.json
```

---

## 2. Exact Data Contracts

### 2.1 Item Type

Frontend and backend must use this shared shape:

```json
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
    "type": "paper_api"
  },
  "insight": {
    "one_line_summary": "Short source-backed summary.",
    "key_points": ["Point 1", "Point 2", "Point 3"],
    "tags": ["VLM", "Benchmark"],
    "impact_score": 82,
    "maturity_score": 70,
    "risk_notes": ["Evaluation scope is narrow."],
    "target_audience": ["VLM researchers", "Benchmark builders"],
    "llm_model": "mock-llm"
  }
}
```

### 2.2 Dashboard Summary Type

```json
{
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
      "star_delta_7d": 220
    }
  ],
  "latest_report_id": "report_2026_07_04"
}
```

### 2.3 Report Type

```json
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
```

---

## 3. Implementation Phases

### Phase 1: Monorepo And Local Runtime

**Goal:** Get a blank but runnable backend/frontend/database stack.

**Owner:** Codex for backend and root setup; Gemini for frontend shell.

**Files:**
- Create: `README.md`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `docker-compose.yml`
- Create: `backend/pyproject.toml`
- Create: `backend/app/main.py`
- Create: `frontend/package.json`
- Create: `frontend/app/layout.tsx`
- Create: `frontend/app/page.tsx`

- [ ] **Step 1: Create root environment file**

Create `.env.example`:

```env
POSTGRES_USER=radar
POSTGRES_PASSWORD=radar
POSTGRES_DB=ai_research_radar
DATABASE_URL=postgresql+psycopg://radar:radar@postgres:5432/ai_research_radar
REDIS_URL=redis://redis:6379/0
BACKEND_PORT=8000
FRONTEND_PORT=3000
LLM_PROVIDER=mock
OPENAI_API_KEY=
GEMINI_API_KEY=
GITHUB_TOKEN=
```

- [ ] **Step 2: Create Docker Compose**

Create `docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: radar
      POSTGRES_PASSWORD: radar
      POSTGRES_DB: ai_research_radar
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7
    ports:
      - "6379:6379"

  backend:
    build:
      context: ./backend
    env_file:
      - .env.example
    ports:
      - "8000:8000"
    depends_on:
      - postgres
      - redis

  frontend:
    build:
      context: ./frontend
    environment:
      NEXT_PUBLIC_API_BASE_URL: http://localhost:8000
    ports:
      - "3000:3000"
    depends_on:
      - backend

volumes:
  postgres_data:
```

- [ ] **Step 3: Implement backend health endpoint**

Create `backend/app/main.py`:

```python
from fastapi import FastAPI

app = FastAPI(title="AI Research Radar API", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
```

- [ ] **Step 4: Verify backend health**

Run:

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

Expected:

```text
Uvicorn running on http://127.0.0.1:8000
```

Open:

```text
http://localhost:8000/health
```

Expected JSON:

```json
{"status":"ok"}
```

### Phase 2: Database Schema And Seed Data

**Goal:** Store sources, items, AI insights, tags, and reports.

**Owner:** Codex.

**Files:**
- Create: `backend/app/models/source.py`
- Create: `backend/app/models/item.py`
- Create: `backend/app/models/ai_insight.py`
- Create: `backend/app/models/report.py`
- Create: `backend/app/models/tag.py`
- Create: `backend/app/db/session.py`
- Create: `data/seed/papers.json`
- Create: `data/seed/projects.json`
- Create: `data/seed/models.json`

- [ ] **Step 1: Define database models**

Tables:

```text
sources:
  id uuid primary key
  name text not null
  type text not null
  base_url text
  enabled boolean default true
  last_fetched_at timestamp

items:
  id uuid primary key
  source_id uuid references sources(id)
  item_type text not null
  title text not null
  url text not null unique
  external_id text
  published_at timestamp
  raw_summary text
  language text default 'en'
  created_at timestamp
  updated_at timestamp

ai_insights:
  id uuid primary key
  item_id uuid references items(id)
  one_line_summary text not null
  key_points jsonb not null
  tags jsonb not null
  impact_score integer
  maturity_score integer
  risk_notes jsonb not null
  target_audience jsonb not null
  llm_provider text not null
  llm_model text not null
  created_at timestamp

reports:
  id uuid primary key
  report_type text not null
  title text not null
  period_start date not null
  period_end date not null
  markdown_content text not null
  json_content jsonb not null
  created_at timestamp
```

- [ ] **Step 2: Add seed data**

Seed minimum:

```text
data/seed/papers.json: 20 papers
data/seed/projects.json: 20 projects
data/seed/models.json: 10 models
```

Each seed item must include:

```json
{
  "item_type": "paper",
  "title": "Example",
  "url": "https://example.com",
  "external_id": "example",
  "published_at": "2026-07-04T00:00:00Z",
  "raw_summary": "Short source text.",
  "tags": ["VLM", "Benchmark"]
}
```

- [ ] **Step 3: Verify seed import**

Run:

```bash
cd backend
pytest tests/test_seed_import.py -v
```

Expected:

```text
3 passed
```

### Phase 3: API Contract

**Goal:** Expose stable APIs before frontend real integration.

**Owner:** Codex.

**Files:**
- Create: `backend/app/schemas/item.py`
- Create: `backend/app/schemas/dashboard.py`
- Create: `backend/app/schemas/report.py`
- Create: `backend/app/api/routes_items.py`
- Create: `backend/app/api/routes_dashboard.py`
- Create: `backend/app/api/routes_reports.py`
- Create: `docs/api.md`

- [ ] **Step 1: Implement item list API**

Endpoint:

```http
GET /api/items?type=paper&tag=VLM&sort=published_at&page=1&page_size=20
```

Acceptance:

```text
Returns HTTP 200.
Returns items array.
Supports item_type filter.
Supports tag filter.
Supports pagination.
```

- [ ] **Step 2: Implement item detail API**

Endpoint:

```http
GET /api/items/{item_id}
```

Acceptance:

```text
Returns HTTP 200 for existing item.
Returns HTTP 404 for missing item.
Includes source and insight.
```

- [ ] **Step 3: Implement dashboard API**

Endpoint:

```http
GET /api/dashboard/summary
```

Acceptance:

```text
Returns counts for papers, projects, models.
Returns top tags.
Returns hot projects.
Returns latest_report_id or null.
```

- [ ] **Step 4: Implement report APIs**

Endpoints:

```http
GET /api/reports
GET /api/reports/latest
GET /api/reports/{report_id}
POST /api/reports/generate
```

Acceptance:

```text
Reports list returns newest first.
Latest returns newest daily or weekly report.
Generate creates a Markdown report from current items.
```

- [ ] **Step 5: Freeze API docs**

Create `docs/api.md` with:

```text
Endpoint
Query parameters
Response JSON
Error response
Frontend usage note
```

### Phase 4: Data Ingestion

**Goal:** Add real source-backed data ingestion with controlled scope.

**Owner:** Codex.

**Files:**
- Create: `backend/app/services/arxiv_service.py`
- Create: `backend/app/services/github_service.py`
- Create: `backend/app/services/hf_service.py`
- Create: `backend/app/services/dedup_service.py`
- Create: `backend/app/workers/scheduler.py`

- [ ] **Step 1: Implement arXiv ingestion**

Input topics:

```text
cs.AI
cs.CL
cs.CV
cs.LG
```

Search keywords:

```text
VLM
multimodal
agent
RAG
benchmark
vision-language
```

Acceptance:

```text
Fetches at most 50 papers per run.
Deduplicates by arXiv id and URL.
Stores item_type = paper.
Does not fail whole run if one record is malformed.
```

- [ ] **Step 2: Implement GitHub ingestion**

Search queries:

```text
topic:ai-agent stars:>50 pushed:>2026-01-01
topic:rag stars:>50 pushed:>2026-01-01
topic:multimodal stars:>50 pushed:>2026-01-01
topic:llm stars:>50 pushed:>2026-01-01
```

Acceptance:

```text
Fetches at most 50 repos per run.
Stores item_type = project.
Stores stars, forks, language in json_content or metadata.
Handles missing GITHUB_TOKEN with a clear warning.
```

- [ ] **Step 3: Implement Hugging Face model ingestion**

First version may use a small configurable list of model ids.

Acceptance:

```text
Fetches at most 30 models per run.
Stores item_type = model.
Stores license, tags, downloads when available.
```

### Phase 5: LLM Insight Pipeline

**Goal:** Generate structured, source-backed AI insights without tying code to one model provider.

**Owner:** Codex.

**Files:**
- Create: `backend/app/services/llm_provider.py`
- Create: `backend/app/services/insight_service.py`
- Create: `backend/app/services/prompts.py`
- Create: `backend/tests/test_insight_service.py`

- [ ] **Step 1: Define provider interface**

Interface:

```python
from typing import Protocol


class LLMProvider(Protocol):
    def generate_json(self, system_prompt: str, user_prompt: str) -> dict:
        ...
```

- [ ] **Step 2: Implement mock provider**

Acceptance:

```text
Works without API keys.
Returns deterministic JSON.
Enables frontend/backend demo offline.
```

- [ ] **Step 3: Implement insight prompt**

Prompt output must match:

```json
{
  "one_line_summary": "string",
  "key_points": ["string"],
  "tags": ["string"],
  "impact_score": 0,
  "maturity_score": 0,
  "risk_notes": ["string"],
  "target_audience": ["string"]
}
```

Rules:

```text
Only use the supplied title, summary, README, and metadata.
Do not invent paper results.
If evidence is insufficient, write "insufficient evidence".
Keep one_line_summary under 35 Chinese characters or 25 English words.
```

- [ ] **Step 4: Verify AI pipeline**

Run:

```bash
cd backend
pytest tests/test_insight_service.py -v
```

Expected:

```text
All generated insights contain required fields.
No insight is saved without source URL.
```

### Phase 6: Frontend Screens

**Goal:** Build a polished dashboard that can work with mock data first, then real APIs.

**Owner:** Gemini.

**Files:**
- Create: `frontend/lib/types.ts`
- Create: `frontend/lib/api.ts`
- Create: `frontend/lib/mock-data.ts`
- Create: `frontend/app/page.tsx`
- Create: `frontend/app/papers/page.tsx`
- Create: `frontend/app/projects/page.tsx`
- Create: `frontend/app/models/page.tsx`
- Create: `frontend/app/reports/page.tsx`
- Create: `frontend/app/items/[id]/page.tsx`
- Create: `frontend/components/items/ItemCard.tsx`
- Create: `frontend/components/items/ItemFilters.tsx`
- Create: `frontend/components/dashboard/MetricCard.tsx`
- Create: `frontend/components/reports/MarkdownReport.tsx`

- [ ] **Step 1: Implement shared TypeScript types**

Create `frontend/lib/types.ts` matching the API contract:

```ts
export type ItemType = "paper" | "project" | "model" | "article";

export interface ItemSummary {
  id: string;
  item_type: ItemType;
  title: string;
  url: string;
  published_at: string | null;
  one_line_summary: string;
  tags: string[];
}

export interface DashboardSummary {
  paper_count_today: number;
  project_count_today: number;
  model_count_today: number;
  total_items: number;
  top_tags: { tag: string; count: number }[];
  hot_projects: {
    id: string;
    title: string;
    url: string;
    stars: number;
    star_delta_7d: number;
  }[];
  latest_report_id: string | null;
}
```

- [ ] **Step 2: Implement API client**

Create `frontend/lib/api.ts`:

```ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}
```

- [ ] **Step 3: Dashboard page acceptance**

The Dashboard must show:

```text
Four metric cards.
Top tags chart.
Hot projects table.
Latest report preview.
Navigation to Papers, Projects, Models, Reports.
```

- [ ] **Step 4: List pages acceptance**

Each list page must show:

```text
Search input.
Tag filter.
Sort dropdown.
Cards with title, summary, tags, source link.
Empty state.
Loading state.
Error state.
```

- [ ] **Step 5: Detail page acceptance**

The detail page must show:

```text
Title.
Source link.
Raw summary.
AI one-line summary.
Key points.
Risk notes.
Target audience.
Related tags.
```

### Phase 7: Report Generation

**Goal:** Produce a useful Markdown daily/weekly report.

**Owner:** Codex backend, Gemini frontend rendering.

**Files:**
- Create: `backend/app/services/report_service.py`
- Create: `backend/tests/test_report_service.py`
- Create: `frontend/components/reports/MarkdownReport.tsx`

- [ ] **Step 1: Define report template**

Markdown structure:

```markdown
# AI Research Daily - YYYY-MM-DD

## Executive Summary

## Top Papers

## Top GitHub Projects

## Model Releases

## Emerging Tags

## Watch List

## Sources
```

- [ ] **Step 2: Generate report from selected items**

Rules:

```text
Top Papers: max 5.
Top Projects: max 5.
Model Releases: max 5.
Every listed item must include URL.
No section should contain invented claims.
```

- [ ] **Step 3: Frontend report rendering**

Acceptance:

```text
Markdown renders cleanly.
Copy Markdown button works.
Source links are clickable.
```

### Phase 8: Packaging For GitHub

**Goal:** Make the repository look like a serious open source project.

**Owner:** Both.

**Files:**
- Modify: `README.md`
- Create: `docs/screenshots/dashboard.png`
- Create: `docs/screenshots/papers.png`
- Create: `CONTRIBUTING.md`
- Create: `LICENSE`
- Create: `ROADMAP.md`

- [ ] **Step 1: README must include**

```text
Project pitch.
Screenshots.
Feature list.
Architecture diagram.
Quick start.
Environment variables.
API docs link.
Roadmap.
Non-financial / non-investment disclaimer if stock examples are ever mentioned.
```

- [ ] **Step 2: Quick start must work**

Command:

```bash
cp .env.example .env
docker compose up --build
```

Expected:

```text
Backend: http://localhost:8000/docs
Frontend: http://localhost:3000
```

- [ ] **Step 3: Final release checklist**

```text
All tests pass.
Frontend builds.
Backend OpenAPI loads.
Seed data visible.
README screenshots match current UI.
No API keys committed.
No generated caches committed.
```

---

## 4. Testing Matrix

### Backend Tests

Run:

```bash
cd backend
pytest -v
```

Required tests:

```text
test_health.py: /health returns ok.
test_items_api.py: list/detail/filter/pagination.
test_report_service.py: report includes source links.
test_insight_service.py: mock provider returns required fields.
test_seed_import.py: seed files import without duplicates.
```

### Frontend Tests

Run:

```bash
cd frontend
npm run lint
npm run build
```

Required checks:

```text
No TypeScript errors.
No broken imports.
Dashboard builds.
All route files compile.
```

### Integration Smoke Test

Run:

```bash
docker compose up --build
```

Manual checks:

```text
Open http://localhost:3000.
Open http://localhost:8000/docs.
Click Papers, Projects, Models, Reports.
Open one detail page.
Generate one report.
```

---

## 5. Day-By-Day Work Plan

### Day 1

- Codex: create monorepo, backend health, Docker Compose.
- Gemini: create Next.js shell, navigation layout, empty Dashboard.
- Output: both apps boot locally.

### Day 2

- Codex: create database models and seed import.
- Gemini: create mock data, cards, filters, list layout.
- Output: frontend shows mock Papers/Projects/Models.

### Day 3

- Codex: implement `/api/items`, `/api/dashboard/summary`.
- Gemini: replace mock dashboard with API client fallback.
- Output: Dashboard reads backend data.

### Day 4

- Codex: implement arXiv and GitHub ingestion.
- Gemini: polish Papers and Projects pages.
- Output: real papers/projects appear in database.

### Day 5

- Codex: implement mock LLM provider and insight service.
- Gemini: implement detail page.
- Output: item details show source-backed insight.

### Day 6

- Codex: implement report generation.
- Gemini: implement Reports page and Markdown renderer.
- Output: daily report is generated and displayed.

### Day 7

- Both: fix integration bugs, add screenshots, improve README.
- Output: GitHub-ready v0.1.0.

---

## 6. Definition Of Done

The project is ready to upload when:

- Backend tests pass.
- Frontend build passes.
- Docker Compose starts all services.
- README explains what the project is in the first screen.
- Screenshots show actual UI.
- Demo data is visible without paid API keys.
- API keys are only in `.env`, never in git.
- Generated AI text always has source links.

