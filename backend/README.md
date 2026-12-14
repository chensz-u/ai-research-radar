# AI Research Radar API

FastAPI 服务负责采集、URL 去重、条目查询和 Markdown 报告。应用从 `app.main:app` 启动。

在源码仓库的 `backend/` 目录中运行。默认数据库位于该目录，第一次启动时从 [data/seed](../data/seed/) 读取样例。可用 `DATABASE_URL` 和 `SEED_DIR` 替换这两个位置。

```sh
python -m pip install .
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

[完整演示](../README.md) · [接口说明](../docs/api.md) · [响应字段](../docs/frontend-contract.md) · [交互文档](http://127.0.0.1:8000/docs)
