# AI Research Radar

把 arXiv 论文、GitHub 开源项目和 Hugging Face 模型发布放进同一个看板。按日期生成 Markdown 简报时，可以从报告里的链接回到原始条目，再核对标题、发布时间与摘要。

[快速查看 API](docs/api.md) · [前后端数据约定](docs/frontend-contract.md) · [去重逻辑](backend/app/services/dedup_service.py) · [报告生成](backend/app/services/report_service.py)

## 先生成一份日报

项目提供[示例数据](data/seed/)。本地默认使用 SQLite 和模拟摘要，安装依赖后可以离线查看样例，无需模型密钥。

**终端一**　在仓库根目录进入后端。建议使用 Python 3.11 的独立虚拟环境。

```sh
cd backend
python -m pip install .
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**终端二**　从仓库根目录进入前端。推荐 Node.js 22。

```sh
cd frontend
npm ci
npm run dev
```

1. 打开 [研究看板](http://localhost:3000)，分别浏览[论文](http://localhost:3000/papers)、[项目](http://localhost:3000/projects)和[模型](http://localhost:3000/models)。
2. 打开 [FastAPI 交互文档](http://127.0.0.1:8000/docs)，展开 `POST /api/reports/generate`，点击 **Try it out** 后提交以下请求。
3. 查看响应中的 `item_ids` 和 `markdown_content`。报告末尾的 `Sources` 列出原始链接，也可以从[报告页](http://localhost:3000/reports)继续阅读。

```json
{
  "report_type": "daily",
  "period_start": "2026-07-04",
  "period_end": "2026-07-04"
}
```

前端 GET 请求失败时会展示内置样例。要确认页面数据来自后端，可对照 [看板接口](http://127.0.0.1:8000/api/dashboard/summary) 和 [最新报告](http://127.0.0.1:8000/api/reports/latest)。

## 从采集到报告

| 环节 | 处理方式 | 代码与测试 |
| --- | --- | --- |
| 采集 | 三个来源的记录统一为标题、来源、类型、原文地址和发布时间等字段。 | [采集测试](backend/tests/test_ingestion_services.py) |
| 去重 | 根据 URL 检查已有条目，分别计数新增、重复与无效输入。 | [去重服务](backend/app/services/dedup_service.py) · [测试](backend/tests/test_dedup_service.py) |
| 摘要 | 默认使用模拟提供方。可单独配置 OpenAI 接口，在采集预览中生成结构化摘要。 | [模型接口](backend/app/services/llm_provider.py) · [摘要服务](backend/app/services/insight_service.py) |
| 报告 | 按日期选择最多 10 条记录，按论文、项目和模型分组，保留来源。相同类型和日期范围再次请求时复用已存报告。 | [报告服务](backend/app/services/report_service.py) · [API 测试](backend/tests/test_reports_api.py) |
| 调度 | 启用后，每 6 小时采集论文和开源项目，每 12 小时采集模型。日报任务按 UTC 时间执行。 | [APScheduler 任务](backend/app/workers/scheduler.py) |

报告有一项需要注意的取舍。指定日期范围没有条目时，系统会选取最近的记录。需要严格按日期统计时，请核对条目的实际发布时间。

## 连接真实数据源

在 `backend/` 下执行一次小批量采集。此命令会请求外部服务并向当前数据库写入新条目。

```sh
python -m scripts.smoke_ingestion --sources arxiv,github --max-results 2
```

命令输出采集数量、新增数、重复数、无效数和摘要预览。默认 `LLM_PROVIDER=mock`。如需调用真实模型，在后端进程的本地环境中设置 `LLM_PROVIDER=openai` 和 `OPENAI_API_KEY`。请勿将密钥写入仓库。

## 使用 Docker Compose

需要 PostgreSQL 时，在仓库根目录运行以下命令。

```sh
docker compose build
docker compose up -d
docker compose ps
```

打开 [前端](http://localhost:3000) 和 [后端健康检查](http://localhost:8000/health)。结束演示后运行 `docker compose down`。Compose 会启动 PostgreSQL、Redis、FastAPI 和 Next.js。当前定时任务由 APScheduler 运行，Redis 为预留服务。

| 设置 | 本地与容器的区别 |
| --- | --- |
| `DATABASE_URL` | 本地默认写入 `backend/ai_research_radar.db`，Compose 使用 PostgreSQL。 |
| `AUTO_SEED`、`SEED_DIR` | 本地默认导入仓库内的示例数据，容器内目录为 `/data/seed`。 |
| `ENABLE_SCHEDULER` | 本地默认关闭，Compose 显式开启，会定时访问外部服务。 |
| `NEXT_PUBLIC_API_BASE_URL` | 前端默认请求 `http://localhost:8000`。默认跨域来源为 `http://localhost:3000`。 |
| `PYTHON_IMAGE`、`NODE_IMAGE`、`POSTGRES_IMAGE`、`REDIS_IMAGE` | 可在 Compose 启动前指定镜像。默认分别使用 Python 3.11、Node 22、PostgreSQL 16 和 Redis 7。 |

[Compose 文件](docker-compose.yml)显式加载 [.env.example](.env.example) 作为后端环境，并单独设置种子目录与调度选项。要在容器里更换模型或连接配置，请使用本地 Compose 覆盖文件。

## 开发与验证

后端使用 FastAPI、SQLAlchemy、Pydantic，前端使用 Next.js、TypeScript、Tailwind CSS。开发中使用 Codex 辅助后端、测试和部署工作，使用 Gemini 辅助前端开发。

```sh
# backend/
python -m pip install pytest pytest-asyncio
python -m pytest -q

# frontend/
npm run lint
npm run build
```

[后端说明](backend/README.md) · [前端说明](frontend/README.md) · [MIT 许可](LICENSE)
