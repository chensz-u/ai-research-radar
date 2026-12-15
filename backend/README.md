# AI Research Radar 后端

在 `backend/` 目录使用 Python 3.11 启动一个 Uvicorn 进程。默认数据库是当前目录的 `ai_research_radar.db`，首次启动会导入 [50 条示例](../data/seed/)。本地和 Docker Compose 默认关闭外部采集调度。

```sh
python -m pip install .
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

## 采集与补采

打开 [交互文档](http://127.0.0.1:8000/docs)。查询状态不会触发采集。下面的 POST 请求会访问所选数据源并写入当前数据库。

1. 请求 `GET /api/ingestion/status` 查看来源进度和最近 20 个批次。
2. 请求 `POST /api/ingestion/run`，用 `{"sources":["github"]}` 只采 GitHub，或用 `{}` 采全部。响应中的 `runs[0]` 记录本轮结果。HTTP 200 时仍需检查每个来源的状态。
3. 失败时，向 `POST /api/ingestion/runs/{id}/retry` 提交失败批次的 ID。系统只补采最新一次仍在失败的来源，沿用该次起点。已恢复的来源不会反复请求。
4. 若要查找晚到的数据，传入更早的 UTC 起点，例如 `{"sources":["arxiv"],"since":"2026-07-04T00:00:00Z"}`。日期应按需要选择，过长的区间可能超过服务的分页范围。

首次未指定起点时，arXiv 和 GitHub 各取最近 50 条，Hugging Face 取最近 30 条。后续按来源分页，直到上次成功保存的最新时间，包含时间相同的记录。全程使用项目已有的筛选条件，查询范围限于相应订阅。GitHub 最多读 1,000 条，arXiv 最多读 10,000 条，Hugging Face 最多读 100 页。未能在上限内完成增量读取会记录失败，保留旧进度。日期更早的漏项需要显式补采。

每个来源单独提交数据、进度和相关报告版本。来源失败会回滚本次写入，保留其他成功来源。重复 URL 不新增条目。已采集条目按时间更新，新采集数据与示例 URL 相同时沿用条目 ID 并替换示例内容。查询 `/api/items` 可核对 `data_origin`。`collected` 表示条目来自采集流程，摘要仍可由模拟提供方生成。

## 报告的数据范围

首次采集前，生成的报告标为 `data_scope: "preview"`，可包含示例及出处未知的旧条目。数据库有采集批次，或独立预览脚本已写入采集条目时，报告改为 `"collected"`。查询先排除示例和出处未知的条目，再按 UTC 时间选取最多 10 条。首次采集失败或返回空结果也会更新预览，保留原版供查阅。

每版报告的数据范围按报告 ID 和版本号存入 `report_scopes`。Markdown 的 `Sources` 记录生成时各条目的出处，同一 URL 后来由示例转为采集数据，旧版仍显示 `[seed]`。升级前未记录范围的版本及导入的示例报告返回 `data_scope: null`。需要按新规则查看旧报告时，可重新生成同一日期的报告。

## 调度与恢复

设置 `ENABLE_SCHEDULER=true` 后重新启动。APScheduler 每 6 小时采集 arXiv 和 GitHub，每 12 小时采集 Hugging Face，每天 UTC 00:10 生成前一天的日报。日报只选指定 UTC 日期范围内有发布时间的条目。补采改变选中条目、报告内容或来源状态时，系统自动保留旧版本并更新现有报告。报告的来源状态记录目标日期结束后的检查进度，受上述订阅与分页范围限制。

部署使用单个后端进程。HTTP 和调度器复用进程内互斥锁，手动采集与活动批次冲突时返回 409。服务重启时，未提交的来源会标记为失败，持久化成功进度保留。可从状态页发起补采。独立的 `python -m scripts.smoke_ingestion` 是小批量抓取与摘要预览工具，不推进定时任务进度。

## 首次启动与旧库

- 可通过 `DATABASE_URL` 指向 SQLite 或 PostgreSQL，通过 `SEED_DIR` 更换示例目录。仅使用采集数据时建议使用空库并设置 `AUTO_SEED=false`。关闭导入会保留已有记录。
- 启动时通过 SQLAlchemy 创建缺少的表，分别存放采集批次、来源进度、条目出处及报告历史。旧条目与报告仍使用原 ID。可以与示例文件中的 ID、URL、标题、来源、类型和发布时间匹配的旧条目标为 `seed`，其余未曾记录出处的旧条目保留为 `unknown`。
- 启动不需要外部模型。使用 `python -m pip install pytest` 后运行 `python -m pytest -q`，测试采用临时数据库、模拟外部响应和本地示例。

[完整演示](../README.md) · [接口说明](../docs/api.md) · [响应字段](../docs/frontend-contract.md)
