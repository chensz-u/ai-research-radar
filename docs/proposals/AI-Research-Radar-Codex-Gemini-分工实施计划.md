# AI Research Radar Codex/Gemini 分工实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 由 Codex 负责除前端 UI 实现以外的全部工程工作，Gemini 只负责 Next.js 前端页面和组件，实现一个可上传 GitHub、可本地运行、带来源引用的 AI Research Radar。

**Architecture:** Codex 先定义 monorepo、API 契约、mock 数据、后端服务、数据库、采集任务、AI 摘要、报告生成和 Docker 启动方式；Gemini 只消费 Codex 提供的 `docs/frontend-contract.md`、`openapi.json` 和 `frontend/lib/mock-data.ts`，不得自行更改接口字段。前端与后端通过 REST API 对接，第一版允许前端先用 mock data，最终必须切换到真实 API。

**Tech Stack:** FastAPI, PostgreSQL, SQLAlchemy, Alembic, APScheduler, pytest, Docker Compose, Next.js, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, Recharts.

---

## 0. 总原则

### 0.1 分工边界

Codex 负责：

- 项目架构。
- 后端代码。
- 数据库 schema。
- API 契约。
- mock 数据。
- 数据采集。
- AI 摘要。
- 报告生成。
- Docker Compose。
- 测试。
- README、技术文档、部署文档。
- GitHub 仓库整理和发布。

Gemini 负责：

- `frontend/` 内的 Next.js 页面。
- `frontend/components/` 内的 UI 组件。
- `frontend/lib/api.ts` 的前端请求封装。
- `frontend/lib/types.ts` 的 TypeScript 类型镜像。
- 前端视觉设计、响应式布局、交互状态。

Gemini 不负责：

- 改后端接口。
- 改数据库。
- 改 Docker Compose。
- 设计新字段。
- 写采集任务。
- 写 AI 提示词。
- 改报告生成逻辑。

### 0.2 API 契约优先级

字段来源优先级：

```text
docs/frontend-contract.md
  > backend OpenAPI schema
  > frontend mock-data.ts
  > Gemini 临时假设
```

如果 Gemini 需要新增字段，必须先提出：

```text
字段名：
类型：
展示位置：
为什么现有字段不够：
是否必须第一版支持：
```

Codex 决定是否加入 API。

### 0.3 第一版验收标准

第一版必须满足：

- `docker compose up --build` 能启动完整系统。
- 后端 API 文档可访问：`http://localhost:8000/docs`。
- 前端可访问：`http://localhost:3000`。
- Dashboard、Papers、Projects、Models、Reports、Detail 六类页面可用。
- 数据可来自 seed，但 API 形状必须是真实后端返回。
- 每条 AI 摘要都显示来源 URL。
- 前端无 TypeScript build error。
- 后端 pytest 通过。

---

## 1. Codex 第一阶段：项目骨架和契约冻结

**目标：** 先把 Gemini 要用的接口和 mock 数据定死，让前端可以独立开工。

**Codex 创建文件：**

- `README.md`
- `.env.example`
- `.gitignore`
- `docker-compose.yml`
- `docs/product-spec.md`
- `docs/technical-design.md`
- `docs/frontend-contract.md`
- `docs/api.md`
- `data/seed/papers.json`
- `data/seed/projects.json`
- `data/seed/models.json`
- `backend/app/main.py`
- `backend/app/schemas/item.py`
- `backend/app/schemas/dashboard.py`
- `backend/app/schemas/report.py`
- `frontend/lib/types.ts`
- `frontend/lib/mock-data.ts`

### Task 1.1: Codex 定义共享类型

- [ ] **Step 1: 创建 `docs/frontend-contract.md`**

必须写入以下字段契约：

```ts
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
    language: string | null;
  }[];
  latest_report_id: string | null;
}

export interface ReportSummary {
  id: string;
  report_type: "daily" | "weekly" | "topic";
  title: string;
  period_start: string;
  period_end: string;
  markdown_content: string;
  item_ids: string[];
  created_at: string;
}
```

- [ ] **Step 2: 创建 `frontend/lib/types.ts`**

内容必须与 `docs/frontend-contract.md` 一致。Gemini 只能 import 这里的类型，不允许在页面里重复定义接口。

- [ ] **Step 3: 创建 `frontend/lib/mock-data.ts`**

必须导出：

```ts
export const mockDashboardSummary: DashboardSummary = ...
export const mockPapers: ItemSummary[] = ...
export const mockProjects: ItemSummary[] = ...
export const mockModels: ItemSummary[] = ...
export const mockReports: ReportSummary[] = ...
```

数量要求：

```text
mockPapers: 至少 6 条
mockProjects: 至少 6 条
mockModels: 至少 4 条
mockReports: 至少 2 条
```

- [ ] **Step 4: 验收**

Gemini 开始前必须能看到：

```text
docs/frontend-contract.md
frontend/lib/types.ts
frontend/lib/mock-data.ts
```

且三者字段一致。

### Task 1.2: Codex 提供 API 文档

- [ ] **Step 1: 创建 `docs/api.md`**

必须包含这些接口：

```http
GET /health
GET /api/dashboard/summary
GET /api/items
GET /api/items/{item_id}
GET /api/reports
GET /api/reports/latest
GET /api/reports/{report_id}
POST /api/reports/generate
```

- [ ] **Step 2: 为 `/api/items` 写清查询参数**

```text
type: paper | project | model | article
tag: string
q: string
sort: published_at | impact_score | maturity_score | title
order: asc | desc
page: number
page_size: number
```

- [ ] **Step 3: 为错误返回写清格式**

```json
{
  "detail": {
    "code": "ITEM_NOT_FOUND",
    "message": "Item not found"
  }
}
```

---

## 2. Gemini 前端任务包

**目标：** Gemini 只根据 Codex 给的契约做页面，不碰后端。

**Gemini 只允许修改：**

- `frontend/app/**`
- `frontend/components/**`
- `frontend/lib/api.ts`
- `frontend/lib/types.ts`
- `frontend/lib/mock-data.ts`
- `frontend/package.json`
- `frontend/tailwind.config.ts`
- `frontend/next.config.ts`

**Gemini 不允许修改：**

- `backend/**`
- `docker-compose.yml`
- `docs/api.md`
- `docs/frontend-contract.md`
- `data/seed/**`

### Task 2.1: Gemini 搭建前端壳

- [ ] **Step 1: 创建基础布局**

文件：

```text
frontend/app/layout.tsx
frontend/components/layout/AppShell.tsx
frontend/components/layout/Sidebar.tsx
frontend/components/layout/Header.tsx
```

页面导航必须包含：

```text
Dashboard
Papers
Projects
Models
Reports
```

- [ ] **Step 2: 创建前端 API client**

文件：`frontend/lib/api.ts`

必须包含：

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

- [ ] **Step 3: 前端验收**

命令：

```bash
cd frontend
npm run build
```

预期：

```text
Compiled successfully
```

### Task 2.2: Gemini 实现 Dashboard

文件：

```text
frontend/app/page.tsx
frontend/components/dashboard/MetricCard.tsx
frontend/components/dashboard/TopTagsChart.tsx
frontend/components/dashboard/HotProjectsTable.tsx
frontend/components/dashboard/LatestReportCard.tsx
```

必须展示：

```text
paper_count_today
project_count_today
model_count_today
total_items
top_tags
hot_projects
latest_report_id
```

验收：

```text
加载状态存在。
错误状态存在。
无数据状态存在。
移动端不横向溢出。
```

### Task 2.3: Gemini 实现列表页

文件：

```text
frontend/app/papers/page.tsx
frontend/app/projects/page.tsx
frontend/app/models/page.tsx
frontend/components/items/ItemCard.tsx
frontend/components/items/ItemFilters.tsx
frontend/components/items/ScoreBadge.tsx
frontend/components/items/TagList.tsx
```

每张卡片必须显示：

```text
title
one_line_summary
tags
published_at
source.name
impact_score
maturity_score
url
```

筛选控件：

```text
搜索 q
标签 tag
排序 sort
顺序 order
```

Gemini 构造请求时只能使用：

```text
/api/items?type=paper&q=...&tag=...&sort=...&order=...&page=1&page_size=20
```

### Task 2.4: Gemini 实现详情页

文件：

```text
frontend/app/items/[id]/page.tsx
frontend/components/items/ItemDetail.tsx
```

必须显示：

```text
title
source.name
url
raw_summary
insight.one_line_summary
insight.key_points
insight.risk_notes
insight.target_audience
insight.tags
insight.llm_model
```

详情页不得展示“推荐购买”“投资建议”这类文案。

### Task 2.5: Gemini 实现报告页

文件：

```text
frontend/app/reports/page.tsx
frontend/components/reports/ReportList.tsx
frontend/components/reports/MarkdownReport.tsx
```

必须支持：

```text
查看最新报告
查看报告列表
复制 Markdown
点击来源链接
```

---

## 3. Codex 后端任务包

### Task 3.1: 后端基础服务

文件：

```text
backend/app/main.py
backend/app/core/config.py
backend/app/core/logging.py
backend/app/db/session.py
backend/app/db/base.py
backend/tests/test_health.py
```

- [ ] **Step 1: 实现 `/health`**

返回：

```json
{"status":"ok"}
```

- [ ] **Step 2: 加 CORS**

允许：

```text
http://localhost:3000
```

- [ ] **Step 3: 后端验收**

```bash
cd backend
pytest tests/test_health.py -v
```

预期：

```text
1 passed
```

### Task 3.2: 数据库和 seed

文件：

```text
backend/app/models/source.py
backend/app/models/item.py
backend/app/models/ai_insight.py
backend/app/models/report.py
backend/app/services/seed_service.py
backend/tests/test_seed_service.py
```

- [ ] **Step 1: 实现数据表**

Codex 必须支持：

```text
sources
items
ai_insights
reports
```

- [ ] **Step 2: 实现 seed 导入**

命令：

```bash
cd backend
python -m app.services.seed_service
```

导入后至少有：

```text
20 papers
20 projects
10 models
1 report
```

- [ ] **Step 3: 验收**

```bash
cd backend
pytest tests/test_seed_service.py -v
```

预期：

```text
All seed records import without duplicate URLs.
```

### Task 3.3: API 实现

文件：

```text
backend/app/api/routes_dashboard.py
backend/app/api/routes_items.py
backend/app/api/routes_reports.py
backend/app/schemas/dashboard.py
backend/app/schemas/item.py
backend/app/schemas/report.py
backend/tests/test_items_api.py
backend/tests/test_dashboard_api.py
backend/tests/test_reports_api.py
```

- [ ] **Step 1: 实现 `/api/dashboard/summary`**

必须返回 `DashboardSummary`。

- [ ] **Step 2: 实现 `/api/items`**

支持：

```text
type
tag
q
sort
order
page
page_size
```

- [ ] **Step 3: 实现 `/api/items/{item_id}`**

不存在返回：

```http
404
```

错误体：

```json
{
  "detail": {
    "code": "ITEM_NOT_FOUND",
    "message": "Item not found"
  }
}
```

- [ ] **Step 4: 实现 reports API**

支持：

```text
GET /api/reports
GET /api/reports/latest
GET /api/reports/{report_id}
POST /api/reports/generate
```

- [ ] **Step 5: 验收**

```bash
cd backend
pytest tests/test_items_api.py tests/test_dashboard_api.py tests/test_reports_api.py -v
```

预期：

```text
All API contract tests pass.
```

### Task 3.4: 数据采集

文件：

```text
backend/app/services/arxiv_service.py
backend/app/services/github_service.py
backend/app/services/hf_service.py
backend/app/services/dedup_service.py
backend/app/workers/scheduler.py
backend/tests/test_dedup_service.py
```

Codex 第一版只需要做到“可运行、可关闭、有限量”。

采集限制：

```text
arXiv: 每次最多 50 条
GitHub: 每次最多 50 条
Hugging Face: 每次最多 30 条
```

关键词：

```text
VLM
multimodal
agent
RAG
benchmark
LLM
```

验收：

```bash
cd backend
pytest tests/test_dedup_service.py -v
```

预期：

```text
Duplicate URLs are not inserted twice.
Malformed source records are skipped with logged warnings.
```

### Task 3.5: AI 摘要和报告

文件：

```text
backend/app/services/llm_provider.py
backend/app/services/prompts.py
backend/app/services/insight_service.py
backend/app/services/report_service.py
backend/tests/test_insight_service.py
backend/tests/test_report_service.py
```

- [ ] **Step 1: 实现 mock LLM provider**

必须不依赖 API key。

输出固定字段：

```json
{
  "one_line_summary": "string",
  "key_points": ["string"],
  "tags": ["string"],
  "impact_score": 70,
  "maturity_score": 60,
  "risk_notes": ["string"],
  "target_audience": ["string"]
}
```

- [ ] **Step 2: 实现 insight 生成**

规则：

```text
只基于 title、raw_summary、url、source metadata。
没有证据就写 insufficient evidence。
保存前校验所有必填字段。
```

- [ ] **Step 3: 实现 report 生成**

报告结构：

```markdown
# AI Research Daily - YYYY-MM-DD

## Executive Summary
## Top Papers
## Top Projects
## Model Releases
## Emerging Tags
## Sources
```

- [ ] **Step 4: 验收**

```bash
cd backend
pytest tests/test_insight_service.py tests/test_report_service.py -v
```

预期：

```text
Insights contain source-backed fields.
Reports include source URLs for every listed item.
```

---

## 4. Codex/Gemini 交接协议

### 4.1 Codex 给 Gemini 的交付包

每次让 Gemini 开工前，Codex 必须提供：

```text
docs/frontend-contract.md
docs/api.md
frontend/lib/types.ts
frontend/lib/mock-data.ts
API base URL
当前可用页面列表
不得修改的文件列表
```

### 4.2 Gemini 每次交付必须说明

Gemini 交付前端时必须返回：

```text
修改了哪些 frontend 文件
新增了哪些组件
运行了什么命令
npm run build 是否通过
有没有字段想让后端新增
```

### 4.3 Codex 合并 Gemini 前端前必须检查

Codex 检查：

```bash
cd frontend
npm run build
```

并检查：

```text
Gemini 是否修改了 backend
Gemini 是否修改了 docs/frontend-contract.md
Gemini 是否使用了不存在的 API 字段
Gemini 是否写死了 mock 数据而没有 API fallback
```

---

## 5. 推荐开发顺序

### Day 1: Codex 先行

Codex 完成：

- monorepo。
- backend health。
- Docker Compose。
- `docs/frontend-contract.md`。
- `frontend/lib/types.ts`。
- `frontend/lib/mock-data.ts`。
- `docs/api.md`。

Gemini 暂不动，等契约冻结。

### Day 2: Gemini 开前端，Codex 开后端

Gemini 完成：

- AppShell。
- Dashboard mock 页面。
- Papers mock 页面。

Codex 完成：

- 数据库模型。
- seed 数据。
- seed 导入测试。

### Day 3: Gemini 页面扩展，Codex API

Gemini 完成：

- Projects 页面。
- Models 页面。
- ItemCard、Filters、ScoreBadge。

Codex 完成：

- `/api/items`。
- `/api/items/{item_id}`。
- `/api/dashboard/summary`。

### Day 4: 前后端第一次联调

Gemini 完成：

- API client 接入。
- mock fallback。
- loading/error/empty states。

Codex 完成：

- CORS。
- API contract tests。
- OpenAPI 检查。

验收：

```text
Frontend can read backend items.
Dashboard can read backend summary.
```

### Day 5: Codex AI 与报告，Gemini 详情与报告页

Gemini 完成：

- Detail 页面。
- Reports 页面。
- Markdown renderer。

Codex 完成：

- mock LLM provider。
- insight service。
- report service。
- reports API。

### Day 6: 数据采集与真实内容

Codex 完成：

- arXiv ingestion。
- GitHub ingestion。
- dedup service。
- scheduler。

Gemini 完成：

- UI polish。
- mobile responsiveness。
- chart polish。

### Day 7: GitHub 发布打磨

Codex 完成：

- README。
- screenshots。
- Docker quick start。
- GitHub topics。
- release tag。

Gemini 完成：

- UI 截图页面状态。
- 视觉细节修复。

---

## 6. 风险控制

### 6.1 最大风险：接口对不上

控制方式：

- Codex 先交付 contract。
- Gemini 只用 contract。
- 所有新增字段走申请。

### 6.2 第二风险：Gemini 前端做太花

控制方式：

- 首页是 dashboard，不做 landing page。
- 信息密度优先。
- 卡片只用于重复 items。
- 不做大 hero。
- 不做无意义动画。

### 6.3 第三风险：Codex 后端范围太大

控制方式：

- 第一版必须支持 seed data。
- 真实采集可开关。
- LLM provider 默认 mock。
- 没有 API key 也能 demo。

---

## 7. 最终验收命令

Codex 最终运行：

```bash
cd backend
pytest -v
```

预期：

```text
All backend tests pass.
```

Gemini/Codex 最终运行：

```bash
cd frontend
npm run build
```

预期：

```text
Build succeeds with no TypeScript errors.
```

整体运行：

```bash
docker compose up --build
```

手动验收：

```text
http://localhost:8000/docs opens.
http://localhost:3000 opens.
Dashboard shows real API data.
Papers/Projects/Models list pages work.
Detail page works.
Reports page works.
Latest report includes source links.
```

---

## 8. 一句话执行策略

Codex 先把“地基、数据、接口、AI、报告、部署”全部铺好，Gemini 只在固定 API 契约上做漂亮前端。这样不会互相踩代码，也不会出现前端想象一套、后端实现另一套的问题。

