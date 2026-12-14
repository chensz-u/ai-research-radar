# AI Research Radar 看板

在 `frontend/` 目录用 Node.js 22 运行。

```sh
npm ci
npm run dev
```

访问 [localhost:3000](http://localhost:3000)。页面包括研究概览、论文、开源项目、模型、[采集](http://localhost:3000/ingestion)和[日报](http://localhost:3000/reports)。详情页路径为 `/items/[id]`。

[请求层](lib/api.ts)默认访问 `http://localhost:8000`。可通过 `NEXT_PUBLIC_API_BASE_URL` 指向其他后端。接口请求失败时页面会提示错误。只想查看前端时，在 `frontend/.env.local` 中设置 `NEXT_PUBLIC_RADAR_DEMO=true` 后重启开发服务器。此模式只展示[本地样例](lib/mock-data.ts)，不能采集或生成报告。恢复联调时移除该设置并重启。

## 浏览器测试

在装好[后端依赖](../backend/README.md)的 Python 环境中运行，保持端口 3000 和 18107 空闲。Playwright 会自动启动前端与临时 SQLite 后端，使用受控响应模拟第三方超时和恢复。

```sh
npx playwright install chromium
npm test
```

[运行完整项目](../README.md) · [数据类型](lib/types.ts) · [接口约定](../docs/frontend-contract.md)
