# AGENTS.md — compose-to-quadlet (`QuadletGen`)

`https://quadletgen.com`（联系 `hello@quadletgen.com`，支持 `PUBLIC_SITE_URL`）。Astro 5 静态站 + Tailwind v4 + TS strict + Vitest/Playwright + esbuild CLI + Cloudflare Workers Static Assets。

## 会话必读与唯一验证命令（cwd 本仓根目录）

开工顺序：`PLAN_90DAY.md` → `NOW.md` → `AGENTS.md` → `LAUNCH_CHECKLIST.md`（上线/统计/IndexNow/推荐链接时）。

```bash
npm test && npm run build && npm run seo:check && npm run test:e2e
npm run verify:all    # 唯一交付门禁：须 exit 0 且同步 PLAN_90DAY.md 与 NOW.md
```

## 致命红线

1. **纯浏览器内存零上传**：Compose YAML、Docker/Podman Run、SELinux、`.env` 密钥拆分与 ZIP 打包全在本地内存执行，严禁经网络或统计事件发送容器定义、凭据、栈名或文件名。
2. **零数量限制与零付费墙**：禁止限制服务数、卷数或 ZIP 导出；保持 MIT 洁净室及 `/about/`、`/terms/` 非关联声明。
3. **本地零外网统计**：`window.dataLayer` 只送去敏事件（`quadlet_export`，`anonymize_ip: true`）；`127.0.0.1` / `localhost` 预览外部请求数为 `0`。
4. **UI 契约与移动端防溢出**：保留 `tests/e2e/quadlet.spec.ts` 全部 `data-testid`（含 `status-banner`、`compose-input`、`unit-file-tabs`、`unit-output`、`dependency-skip-list`、`download-zip-btn` 等），`375x812` 视口保持 `scrollWidth <= 375`。
5. **文案卫生与推荐链接披露**：`scripts/seo-preflight.mjs` 拦截双花括号、TODO、长破折号；开启 VPS 推荐链接须就近披露并加 `rel="sponsored noopener"`（禁用已停运的 Hetzner 推荐、禁用占位代码；`[人工]` 任务属 dake）。
6. **Analytics 身份**：`--project composetoquadlet`（`../../40_shared/analytics-sites.yaml`），拉数前读 `../../40_shared/ANALYTICS.md`，禁传他站 ID。

## 按需文档索引

| 触发场景 | 目标文档 | 说明 |
|---|---|---|
| 21 条内容路由表、12 静态产物、CLI 与 `depends_on` 映射契约 | [docs/routes-and-depends-on.md](docs/routes-and-depends-on.md) | 完整路由清单与 Quadlet 健康/完成条件降级语义 |
