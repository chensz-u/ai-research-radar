# AI Research Radar

把 arXiv 论文、GitHub 开源项目和 Hugging Face 模型发布放进同一个看板。按日期生成 Markdown 简报时，可以从报告里的链接回到原始条目，再核对标题、发布时间与摘要。

一次采集可以部分成功。例如 GitHub 超时，arXiv 和 Hugging Face 的条目仍可入库。重试只请求 GitHub，补齐数据后自动修订受影响的日报。打开历史版本，可以看到先前缺的是哪个来源。

[复现超时和恢复](backend/tests/test_report_versions.py) · [采集与补采](backend/README.md) · [持续集成](https://github.com/chensz-u/ai-research-radar/actions/workflows/ci.yml) · [快速查看 API](docs/api.md) · [前后端数据约定](docs/frontend-contract.md) · [去重逻辑](backend/app/services/dedup_service.py) · [报告生成](backend/app/services/report_service.py)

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
2. 进入[报告页](http://localhost:3000/reports)，选择示例日期 `2026-07-04`，点击 **Generate report**。首次采集前，报告标为 **Local preview**，来源检查显示为待检查。在 **Sources** 中可核对每条记录的出处和原文链接。
3. 要查看接口返回的条目 ID，打开 [FastAPI 交互文档](http://127.0.0.1:8000/docs)，展开 `POST /api/reports/generate`，点击 **Try it out** 后提交以下请求。
4. 查看响应中的 `item_ids` 和 `markdown_content`。报告末尾的 `Sources` 列出原始链接，也可以从[报告页](http://localhost:3000/reports)继续阅读。

```json
{
  "report_type": "daily",
  "period_start": "2026-07-04",
  "period_end": "2026-07-04"
}
```

首次启动采集后，报告只选采集所得的条目，标为 **Collected items only**。即使所有来源都返回空结果，也不会用示例填满日报。可在 **Report version** 切回采集前的预览。看板仍保留示例并标明出处。单独展示前端时，可以启用[只读样例模式](frontend/README.md)。

## 从采集到报告

| 环节 | 处理方式 | 代码与测试 |
| --- | --- | --- |
| 增量采集 | 每个来源记录最近成功保存的时间，分页读到该时间为止。同一时间的记录也参与去重，避免漏掉新出现的条目。 | [分页逻辑](backend/app/services/incremental.py) · [测试](backend/tests/test_incremental_fetch.py) |
| 数据一致性 | 同一来源的条目、采集进度和受影响的报告版本在同一事务提交。某个来源失败时，回滚该来源的写入，保留其他来源的进度。 | [采集编排](backend/app/services/ingestion_service.py) · [测试](backend/tests/test_ingestion_pipeline.py) |
| 去重与更新 | 同一 URL 复用已有 ID，来源更新时同步内容。采集数据可以替换同一 URL 的示例。 | [去重服务](backend/app/services/dedup_service.py) · [测试](backend/tests/test_dedup_service.py) |
| 摘要 | 默认使用模拟提供方。可单独配置 OpenAI 接口，在采集预览中生成结构化摘要。 | [模型接口](backend/app/services/llm_provider.py) · [摘要服务](backend/app/services/insight_service.py) |
| 报告 | 严格按 UTC 日期选取最多 10 条，保留原文链接。数据或来源状态改变时保存新版本，重复生成相同内容会复用已有版本。 | [报告服务](backend/app/services/report_service.py) · [API 测试](backend/tests/test_reports_api.py) |
| 调度 | 启用后，每 6 小时采集论文和开源项目，每 12 小时采集模型。每天 UTC 00:10 生成前一天的日报。 | [APScheduler 任务](backend/app/workers/scheduler.py) |

所选日期没有条目时，报告保留空结果。来源状态表示该日期结束后各来源的检查进展，实际可查范围受订阅条件、首次采集条数和分页上限影响。

## 连接真实数据源

1. 打开[采集页](http://localhost:3000/ingestion)，勾选来源，点击 **Start incremental run**。此操作会请求外部服务并写入当前数据库。查看各来源的新增数、更新数与上次成功进度。
2. 如果只有部分来源失败，点击 **Retry failed sources**。需要补采晚到条目时，用 **Backfill since (UTC)** 指定更早的时间。
3. 返回报告页对比修订前后的内容。无需连接外部服务也能复现这个过程，在 `backend/` 下安装测试依赖后运行以下用例。它模拟 GitHub 超时，断言第一版包含 2 条记录，补采后的第二版包含 3 条，并验证旧版仍可查阅。

```sh
python -m pytest -q tests/test_report_versions.py -k failed_source_retry
```

同一天有示例和采集数据时，可以在 `backend/` 下离线复现筛选和重试。第一个用例模拟三个来源都返回空结果。第二个用例模拟 Hugging Face 超时后补回两条记录，其中一条沿用示例 ID。测试会核对当前版只有这两条，归档版仍保留原来的示例和出处。

```sh
python -m pytest -q tests/test_ingestion_pipeline.py -k "empty_collection or retry_filters"
```

独立的摘要预览脚本也会向数据库写入条目，首次写入后报告同样切换为仅使用采集数据。脚本不会推进定时采集进度。在 `backend/` 下执行以下命令。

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
| `ENABLE_SCHEDULER` | 本地和 Compose 均默认关闭。设为 `true` 并重启后会定时访问外部服务。 |
| `NEXT_PUBLIC_API_BASE_URL` | 前端默认请求 `http://localhost:8000`。默认跨域来源为 `http://localhost:3000`。 |
| `PYTHON_IMAGE`、`NODE_IMAGE`、`POSTGRES_IMAGE`、`REDIS_IMAGE` | 可在 Compose 启动前指定镜像。默认分别使用 Python 3.11、Node 22、PostgreSQL 16 和 Redis 7。 |

[Compose 文件](docker-compose.yml)显式加载 [.env.example](.env.example) 作为后端环境，并单独设置种子目录与调度选项。要在容器里更换模型或连接配置，请使用本地 Compose 覆盖文件。

升级旧库时，启动流程自动创建缺少的表，保留原有条目和报告 ID。部署使用一个 FastAPI 进程，避免多个调度器同时运行。若希望看板也只显示采集数据，请使用空库并设置 `AUTO_SEED=false`。详见[旧库处理与采集上限](backend/README.md)。

## 开发与验证

后端使用 FastAPI、SQLAlchemy、Pydantic，前端使用 Next.js、TypeScript、Tailwind CSS。开发中使用 Codex 辅助后端、测试和部署工作，使用 Gemini 辅助前端开发。

```sh
# backend/
python -m pip install pytest pytest-asyncio
python -m pytest -q

# frontend/
npm run lint
npm run build
npx playwright install chromium
npm test
```

[后端说明](backend/README.md) · [前端说明](frontend/README.md) · [MIT 许可](LICENSE)
