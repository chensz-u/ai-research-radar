# AI Research Radar 技术方案书

## 1. 项目概述

**项目名称：** AI Research Radar

**中文名称：** AI 研究雷达

**项目定位：** 一个面向 AI 学习者、研究者和开发者的信息观测系统，用来自动追踪 AI 论文、GitHub 开源项目、模型发布和技术趋势，并生成带来源引用的结构化摘要、趋势看板和周期报告。

这个项目不做股票推荐、不做投资建议，也不承诺预测未来。它的核心价值是：

- 帮用户更快知道 AI 领域发生了什么。
- 帮用户从大量信息里筛选值得读的论文、项目和模型。
- 帮用户形成可追溯的每日/每周技术情报报告。
- 展示完整的前后端工程能力、AI 总结能力、数据管线能力和产品设计能力。

## 2. 项目目标

### 2.1 第一版目标

第一版只做一个可展示、可运行、可上传 GitHub 的 MVP：

- 自动采集 AI 论文、GitHub 项目和模型更新。
- 对每条信息生成结构化摘要。
- 提供 Dashboard、Papers、Projects、Models、Reports 五个页面。
- 支持关键词搜索、标签筛选、热度排序。
- 每天生成一份 AI Research Daily Report。
- 所有 AI 结论必须保留来源链接。

### 2.2 非目标

第一版不做：

- 用户登录和复杂权限系统。
- 付费订阅。
- 股票推荐、投资建议或交易功能。
- 大规模爬虫平台。
- 复杂知识图谱。
- 多模型自动训练。

## 3. 用户画像

### 3.1 主要用户

- AI 方向学生：想快速追论文和项目。
- 开发者：想知道哪些开源项目值得关注。
- 研究助理：需要定期整理领域动态。
- 内容创作者：需要生成 AI 周报素材。

### 3.2 典型使用场景

1. 用户打开首页，看今天 AI 领域有哪些重要动态。
2. 用户进入 Papers 页面，筛选 VLM、RAG、Agent、LLM、Benchmark 等主题。
3. 用户进入 Project 页面，查看 GitHub star 增速较快的新项目。
4. 用户打开详情页，看 AI 自动摘要、关键贡献、适合人群和来源链接。
5. 用户进入 Reports 页面，导出一份 Markdown 格式周报。

## 4. 核心功能

### 4.1 Dashboard 首页

首页展示全局概览：

- 今日新增论文数量。
- 今日新增 GitHub 项目数量。
- 今日新增模型数量。
- 本周热门主题。
- Star 增速最快的项目。
- 高频关键词。
- 最新日报入口。

### 4.2 Papers 论文模块

数据来源：

- arXiv RSS/API。
- Hugging Face Papers。
- 用户手动添加链接。

字段：

- 标题。
- 作者。
- 发布时间。
- 摘要。
- 原始链接。
- PDF 链接。
- 主题标签。
- AI 一句话总结。
- 方法摘要。
- 贡献点。
- 局限性。
- 适合阅读人群。
- 相关代码链接。

### 4.3 Projects 开源项目模块

数据来源：

- GitHub Search API。
- GitHub Trending 的替代数据源或第三方镜像。
- 用户手动添加仓库。

字段：

- 仓库名。
- 作者/组织。
- README 摘要。
- star 数。
- fork 数。
- 最近更新时间。
- 主要语言。
- 技术标签。
- 项目成熟度评分。
- 使用场景。
- 风险提示。

### 4.4 Models 模型模块

数据来源：

- Hugging Face Hub。
- 模型发布博客。
- 用户手动添加。

字段：

- 模型名。
- 发布组织。
- 模型类型。
- 参数规模。
- 许可证。
- 任务类型。
- 模型卡摘要。
- 适合用途。
- 限制和风险。

### 4.5 Reports 报告模块

报告类型：

- Daily Report。
- Weekly Report。
- Topic Report。

报告内容：

- 本期重要论文。
- 本期热门项目。
- 本期模型发布。
- 主题趋势。
- 值得关注的技术方向。
- 来源链接列表。

报告格式：

- 网页展示。
- Markdown 导出。
- JSON API 输出。

## 5. 系统架构

### 5.1 总体架构

```text
外部数据源
  arXiv / GitHub / Hugging Face / RSS
        ↓
数据采集层
  scheduled crawlers / API fetchers
        ↓
数据清洗层
  normalization / deduplication / tagging
        ↓
AI 分析层
  summary / classification / scoring / report generation
        ↓
存储层
  PostgreSQL / object cache
        ↓
API 层
  FastAPI REST API
        ↓
前端层
  Next.js Dashboard
```

### 5.2 推荐技术栈

后端：

- Python 3.11+
- FastAPI
- PostgreSQL
- SQLAlchemy
- Alembic
- Redis
- Celery 或 APScheduler
- Pydantic
- Docker Compose

前端：

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Recharts 或 ECharts
- TanStack Query

AI 层：

- OpenAI API / Gemini API / 本地模型均可适配。
- 第一版抽象成 `LLMProvider` 接口，避免绑定单一供应商。

部署：

- Docker Compose 本地一键启动。
- 后期可部署到 Render、Railway、Fly.io、Vercel 或云服务器。

## 6. 前后端分工

### 6.1 Codex 负责后端

Codex 后端任务：

- 搭建 FastAPI 项目。
- 设计 PostgreSQL 数据表。
- 编写数据采集任务。
- 编写 LLM 摘要和分类管线。
- 编写 REST API。
- 编写 OpenAPI 文档。
- 编写 Docker Compose。
- 编写后端测试。

后端交付物：

- `backend/` 源码。
- `docker-compose.yml`。
- `.env.example`。
- `docs/api.md`。
- `docs/schema.md`。
- `tests/`。

### 6.2 Gemini 负责前端

Gemini 前端任务：

- 搭建 Next.js 项目。
- 根据 API schema 做 mock data。
- 实现 Dashboard。
- 实现 Papers 列表页。
- 实现 Projects 列表页。
- 实现 Models 列表页。
- 实现 Reports 页面。
- 实现详情页。
- 实现搜索、筛选、排序。

前端交付物：

- `frontend/` 源码。
- 组件库。
- 页面路由。
- API client。
- mock data。
- 基础响应式布局。

## 7. 数据库设计

### 7.1 `sources`

记录外部数据源。

```text
id
name
type
base_url
enabled
last_fetched_at
created_at
updated_at
```

### 7.2 `items`

统一存储论文、项目、模型、文章。

```text
id
source_id
item_type
title
url
external_id
published_at
raw_summary
language
created_at
updated_at
```

`item_type` 可选值：

```text
paper
project
model
article
report
```

### 7.3 `ai_insights`

存储 AI 生成的结构化分析。

```text
id
item_id
one_line_summary
key_points
tags
impact_score
maturity_score
risk_notes
target_audience
source_quotes
llm_provider
llm_model
created_at
```

### 7.4 `reports`

存储日报和周报。

```text
id
report_type
title
period_start
period_end
markdown_content
json_content
created_at
```

### 7.5 `tags`

统一标签。

```text
id
name
category
created_at
```

## 8. API 设计

### 8.1 Dashboard API

```http
GET /api/dashboard/summary
```

返回：

```json
{
  "paper_count_today": 12,
  "project_count_today": 8,
  "model_count_today": 3,
  "top_tags": ["VLM", "Agent", "RAG"],
  "hot_projects": [],
  "latest_report_id": "report_2026_07_04"
}
```

### 8.2 列表 API

```http
GET /api/items?type=paper&tag=VLM&sort=published_at&page=1&page_size=20
```

返回：

```json
{
  "items": [
    {
      "id": "item_001",
      "type": "paper",
      "title": "Example Paper",
      "url": "https://arxiv.org/abs/0000.00000",
      "published_at": "2026-07-04",
      "one_line_summary": "A short source-backed summary.",
      "tags": ["VLM", "Benchmark"]
    }
  ],
  "total": 1
}
```

### 8.3 详情 API

```http
GET /api/items/{item_id}
```

返回单个 item 的完整信息、AI insight 和来源链接。

### 8.4 报告 API

```http
GET /api/reports/latest
GET /api/reports/{report_id}
POST /api/reports/generate
```

## 9. AI 分析流程

### 9.1 单条信息分析

```text
输入：标题、摘要、README、元数据、来源链接
  ↓
清洗：去重、截断、语言检测
  ↓
LLM 分析：
  - 一句话总结
  - 关键贡献
  - 技术标签
  - 风险/限制
  - 适合人群
  ↓
结构化输出：JSON
  ↓
保存到 ai_insights
```

### 9.2 报告生成

```text
选取时间窗口内的 items
  ↓
按主题聚类
  ↓
挑选代表性论文/项目/模型
  ↓
生成 Markdown 报告
  ↓
保留每条来源链接
```

### 9.3 AI 输出原则

- 不编造来源。
- 不把没有来源的内容写成事实。
- 对不确定内容使用“可能”“需要进一步验证”。
- 重要结论必须能追溯到原始链接。
- 摘要要短，详情页再展开。

## 10. 前端页面设计

### 10.1 Dashboard

模块：

- 顶部指标卡。
- 今日热点。
- 趋势标签。
- 热门项目榜。
- 最新报告。

### 10.2 Papers 页面

模块：

- 搜索框。
- 标签筛选。
- 时间筛选。
- 论文卡片列表。
- 排序：最新、影响分、热度。

### 10.3 Projects 页面

模块：

- GitHub 项目卡片。
- star/fork 显示。
- 技术栈标签。
- README 摘要。
- 成熟度评分。

### 10.4 Detail 页面

模块：

- 标题和来源链接。
- AI 一句话总结。
- 关键点。
- 风险和限制。
- 原始摘要。
- 相关项目/论文。

### 10.5 Reports 页面

模块：

- 日报列表。
- 周报列表。
- Markdown 预览。
- 复制 Markdown 按钮。

## 11. 项目目录结构

```text
ai-research-radar/
  README.md
  docker-compose.yml
  .env.example
  backend/
    app/
      main.py
      api/
      core/
      db/
      models/
      schemas/
      services/
      workers/
    tests/
    pyproject.toml
  frontend/
    app/
    components/
    lib/
    types/
    package.json
  docs/
    api.md
    schema.md
    product-spec.md
    technical-design.md
  data/
    seed/
```

## 12. MVP 里程碑

### 第 1 周：项目骨架

- 建立 monorepo。
- 搭建 FastAPI。
- 搭建 Next.js。
- 建立 Docker Compose。
- 定义数据库 schema。
- 定义 OpenAPI 接口。

### 第 2 周：数据采集

- 实现 arXiv 采集。
- 实现 GitHub 仓库采集。
- 实现 Hugging Face 模型采集。
- 做去重和基础标签。

### 第 3 周：AI 分析

- 实现 LLMProvider 抽象。
- 实现单条 item 摘要。
- 实现标签分类。
- 实现日报生成。
- 保存 AI 输出。

### 第 4 周：前端展示

- 实现 Dashboard。
- 实现 Papers 页面。
- 实现 Projects 页面。
- 实现 Reports 页面。
- 实现详情页。

### 第 5 周：打磨和发布

- 完善 README。
- 添加截图。
- 添加示例数据。
- 添加部署说明。
- 添加 GitHub topics。
- 发布 v0.1.0。

## 13. 风险与应对

### 13.1 数据源限制

风险：API 限流、字段变化、网页结构变化。

应对：

- 优先使用官方 API。
- 每个 source 单独封装。
- 采集失败要记录日志，不影响整体系统。

### 13.2 AI 摘要幻觉

风险：AI 可能生成原文没有的信息。

应对：

- 提示词要求只基于输入内容。
- 保存原始文本和来源链接。
- 关键结论旁边展示 source。
- 对低置信度内容标注“不确定”。

### 13.3 项目范围膨胀

风险：一开始想做太多，最后做不完。

应对：

- 第一版只做信息采集、摘要、展示、报告。
- 不做登录、支付、复杂推荐。
- 不做真实大规模爬虫。

### 13.4 前后端接口不一致

风险：Codex 后端和 Gemini 前端各做各的，最后接不上。

应对：

- 先写 OpenAPI。
- 前端用 mock data 开发。
- 所有字段以 `docs/api.md` 为准。
- 每次改 API 都更新 schema。

## 14. GitHub 展示重点

为了让项目上传 GitHub 后更容易被收藏，需要准备：

- 清晰 README。
- 项目截图。
- 架构图。
- 在线 demo 或本地启动说明。
- 示例日报。
- 示例数据。
- Roadmap。
- License。
- Contribution guide。

README 第一屏建议写：

```text
AI Research Radar

A source-backed dashboard for tracking AI papers, GitHub projects,
model releases, and weekly research trends.
```

## 15. 推荐开发顺序

最稳的顺序：

1. 先建 monorepo。
2. 再写 `docs/api.md`。
3. 后端做 mock API。
4. 前端用 mock API 做页面。
5. 后端接真实数据源。
6. 后端接 AI 摘要。
7. 前后端联调。
8. 做 README、截图和 demo。

## 16. 最小可演示版本标准

项目达到下面标准，就可以上传 GitHub 宣传：

- `docker compose up` 可以启动。
- 首页能看到统计数据。
- Papers 页面有至少 20 条示例论文。
- Projects 页面有至少 20 条示例项目。
- Reports 页面有 1 份示例周报。
- 每条 AI 摘要都有来源链接。
- README 有截图、架构图和启动命令。

## 17. 结论

AI Research Radar 是一个比股票推荐系统更安全、更适合 GitHub 展示的项目。它不碰投资建议，而是做信息聚合、AI 总结和趋势观测。这个方向可以很好地展示：

- 后端数据工程能力。
- 前端 Dashboard 设计能力。
- AI 摘要和结构化输出能力。
- 前后端协作能力。
- 产品化和开源项目包装能力。

第一版应当保持克制，先做一个小而完整的系统。只要 README、截图、示例数据和报告做得好，这个项目就会比普通 demo 更像一个真正有人会收藏的开源项目。

