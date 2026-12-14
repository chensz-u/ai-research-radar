# AI Research Radar 看板

在 `frontend/` 目录用 Node.js 22 运行。

```sh
npm ci
npm run dev
```

访问 [localhost:3000](http://localhost:3000)。页面包括研究概览、论文、开源项目、模型和报告。详情页路径为 `/items/[id]`。

[请求层](lib/api.ts)默认访问 `http://localhost:8000`。可通过 `NEXT_PUBLIC_API_BASE_URL` 指向其他后端。GET 请求失败时会在浏览器控制台记录提示，并显示[本地样例](lib/mock-data.ts)。联调时请核对网络请求和后端返回的条目 ID。

[运行完整项目](../README.md) · [数据类型](lib/types.ts) · [接口约定](../docs/frontend-contract.md)
