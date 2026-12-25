# NOW.md

## 2026-12-18 线上核对与文档收口
- **线上同步状态**：`https://quadletgen.com/release.json` 已验证部署为 `main` 最新功能提交 `4d216182590a8739d4252b46b3e838c445c3c477`（`builtAt=2026-12-16T09:12:29.423Z`，21 条路由，`measurementId=G-PK7MR29S6E`），覆盖 `b664a18`（Secrets 切片）与 `4d21618`（Vultr 推荐卡）。
- **只读抽检结果**：`npm run release:check` 退出码 `0`（`routes 21 local / 21 live`、`measurementId`、`commit 4d216182590a` 全部 `match`）。线上 HTTP 200 抽检通过：`/`、`/about/`（含 Secrets 页内链）及重点指南/部署页（`/podman-quadlet-generator/`、`/podman-quadlet-secrets-management/`、`/docker-compose-to-podman-quadlet-migration-guide/`、`/traefik-podman-quadlet-reverse-proxy/`、`/immich-nextcloud-vaultwarden-quadlet-templates/`、`/debug-podman-quadlet-systemd-errors/`、`/quadlet-vs-docker-compose/`）均返回 `200`，页面含 `G-PK7MR29S6E` 与 Vultr 推荐卡（`https://www.vultr.com/?ref=9942674`、`rel="sponsored noopener"`）；`/podman-quadlet-secrets-management/` 已确认包含 `Secret=` 与 `filedriver` 说明。
- **试验与门禁约束**：`/quadlet-vs-docker-compose/` 28 天标题实验（`56dfb4f`，至 `2027-01-07`）与全部冻结 `seoTitle` 保持不变；AdSense 延后闸门保持无广告。
- **文档整理与待授权项**：整理 `AGENTS.md` 精简索引及 `docs/routes-and-depends-on.md` / `docs/changelog/` 归档；文档本地提交后 `HEAD` 将超前线上代码提交 `4d21618`，属预期。`git push origin main` 与 `b664a18` / `4d21618` 上线后的 IndexNow 补推待站长明确授权后执行。

## 工作树去重与发布清单修复（2026-12-07，已上线）
- 外盘工作树的发布清单入口改为优先查找相对共享路径，缺失时使用本机共享脚本；保留健康检查页现有改动与全部冻结标题。子页目录缩为三个相关指南，通用语法表留在首页。
- Node 24.16.0、Chrome 本地运行 `verify:all` 通过：69 项单测、21 路由 SEO 检查和 8 项浏览器测试；`release:check` 运行成功，线上路由数匹配。静态相似度门禁从最高 47.60% / 153 对降至 26.05% / 2 对，严格门禁通过。独立全新会话核验待完成；尚未提交、推送或部署。
- `npm ci` 报告 11 项依赖漏洞（1 low、1 moderate、6 high、3 critical），未在本任务中调整依赖。

## 当前阶段（2026-11-28）
- **当前线上与本地版本（2026-11-28）**：线上 `https://quadletgen.com/release.json` 已于 2026-11-24 部署为 `commit=b56aa7be61b9bd9f9433e60704d65d3e5fb007c7`（Cloudflare Worker `compose-to-quadlet` Version `ed44839f-cfce-49b2-8e7d-52fd0e87e270`，21 条内容路由 = 18 个工具页 + 3 个 E-E-A-T 信任页，`measurementId=G-PK7MR29S6E`，`ahead=0`，`dirtyPaths=[]`）。本地 `HEAD` 与 `origin/main` 均为 `b56aa7b`，当前工作区包含 2026-11-28 首屏转化与核心落地页 UX 收紧优化改动（已通过 `verify:all` 与 `ui-delivery-gate` 多视口核验，尚未 commit、未 push、未部署，待站长确认）。
- **2026-11-28 实测流量与 SERP 状态**：AnySearch 实时 SERP 中 `podlet online` 本站 `/podlet-online-multi-container-network-packager/` 排 **#2**；GSC 28 天曝光 5 天内从 205 涨至 **564**（4 点击）；D1-D4（2026-11-24 至 2026-11-27）GA4 63 会话（58 用户），核心漏斗 `template_loaded=4 -> quadlet_converted=2 -> quadlet_export=0`，外部部署确认数为 0（详见 `/Volumes/WorkSSD/Scratch/astra-7d-sprint/quadlet-7d-tracker.md` 与 `daily-reports/latest.md`）。历史 IndexNow 仅在 2026-11-15 推送过 14 条路由，7 条新增高意图路由待随下次部署一并补推 21 条全量。
- **2026-11-24 合并与线上同步历史**：本地 `main` 于 2026-11-24 快进合并 `origin/main` `369ae95`（Compose volumes 指南与 podlet / self-hosted 标题修正），叠加 D1-D4 转换缺陷修复、GA4 占位符清理与 `/?internal=1` 内部流量标记，经独立核验 PASS 后推送 `b56aa7b` 并上线。下面 2026-11-15 的 14 路由记录是当次部署历史，不是当前规模。
- **代码版本（2026-11-15 上线）**：`main` 已 rebase 到远端 `8f9b5cb`（GA4 `quadlet_converted` 事件）之上，本地提交为 `e56f446` 发布清单、`6a8ba28` depends_on 映射、`a28274c` 站点图标与 favicon/manifest 接线。三个提交均已 push 到 `origin/main`。
- **线上版本（2026-11-15）**：`npx wrangler deploy` 成功，线上 `/release.json` 的 commit 与部署时 `git rev-parse HEAD` 一致，`npm run release:check` 输出 `match`；14 条路由全部 HTTP 200，页面含 `G-PK7MR29S6E`。Worker Version ID 以 `npx wrangler deployments list` 为准，不在文档里固定。
- **GA4 注入事故与修复（2026-11-15）**：本轮第一次部署漏了 `PUBLIC_GA4_MEASUREMENT_ID`，线上页面落成占位 GA4 ID（现已在构建期改为空值兜底，不再写入占位字面量），而 `release:check` 仍报匹配（清单读的是注册表，不是构建产物）。已用 `PUBLIC_SITE_URL=https://quadletgen.com PUBLIC_GA4_MEASUREMENT_ID=G-PK7MR29S6E` 重建并重新部署；共享清单脚本新增“每个构建 HTML 必须含注册表 measurement ID”的强制校验，测试 10/10。今后构建必须显式带环境变量，`npm run cf:deploy` 单独跑会把占位符发上线。
- **线上内容（2026-11-15）**：`https://quadletgen.com/sitemap-0.xml` 为 14 条 URL，与本地 `dist/sitemap-0.xml` 完全一致。五个长尾页均为 HTTP `200`：`/quadlet-depends-on-healthcheck/`、`/quadlet-not-starting-on-boot/`、`/podman-pihole-quadlet/`、`/jellyfin-podman-quadlet/`、`/quadlet-vs-docker-compose/`。仓库内的“五页尚未部署”已过时；2026-11-13 记录仍保留当时状态。
- **本轮验证（2026-11-15，rebase 后）**：`npm run verify:all` 退出码 `0`（Vitest 52/52、Playwright 8/8，14 路由与 12 附属产物）。共享 release 测试 10/10。
- **GitHub 可见性（2026-11-15）**：`gh repo view` 读到 `visibility: PUBLIC`，`isPrivate: false`，仓库 `https://github.com/liqi199315/compose-to-quadlet`。下文 2026-11-12 “仍为私有”是当时记录，不是当前状态。
- **项目路径**：`/Users/dake/Projects/aiapp/30_products/compose-to-quadlet/`（已晋升至 `30_products/` 正式产品目录）
- **品牌与生产域名**：`QuadletGen` / `https://quadletgen.com`（联系邮箱 `hello@quadletgen.com`；2026-11-12 已部署到 Cloudflare Workers 自定义域名，Worker `compose-to-quadlet`，Version ID `5d9f6d3a-eb30-4899-b80c-e671203e5d13`，`https://compose-to-quadlet.liqi199315.workers.dev`）
- **90 天试验窗口**：`2026-11-12` 至 `2027-02-10`（详见 `PLAN_90DAY.md`）
- **主关键词**：`docker compose to quadlet converter`
- **当前流量与转化基线（2026-11-28 更新）**：GSC 28 天曝光 564、4 点击；D1-D4（11-24 至 11-27）GA4 63 会话（`?internal=1` 部分排除自测生效日 2026-11-24）、`template_loaded=4`、`quadlet_converted=2`、`quadlet_export=0`。2026-11-14 的 56 会话记录为早期基线历史。
- **GA4（2026-11-12）**：Property `564011383`（`properties/564011383`，显示名 `quadletgen.com`，时区 `Asia/Shanghai`，货币 `USD`），Web Data Stream `16325768198`，Measurement ID `G-PK7MR29S6E`，默认 URI `https://quadletgen.com`。事件保留 `FOURTEEN_MONTHS` 且 `resetUserDataOnNewActivity=true`。增强衡量已关闭 `siteSearchEnabled` 与 `formInteractionsEnabled`（读回时 proto3 省略 false 字段；先写 true 再写 false 后字段消失）。Key Event `quadlet_export`（`properties/564011383/keyEvents/16325186130`，`ONCE_PER_EVENT`）。
- **Search Console（2026-11-12）**：Site Verification `DNS_TXT` 通过，资源 ID `dns://quadletgen.com`。已验证所有者为 `build-android@charged-sector-382503.iam.gserviceaccount.com` 与 `liqi199315@gmail.com`。域名资源 `sc-domain:quadletgen.com` 注册成功（PUT 204，GET 200，`permissionLevel=siteOwner`）。Sitemap `https://quadletgen.com/sitemap-index.xml` 已提交（PUT 204，GET 200，`lastSubmitted=2026-11-12T07:54:30.598Z`，提交时 `isPending=true`，warnings `0`，errors `0`）。
- **IndexNow（2026-11-12）**：`https://api.indexnow.org/indexnow` 返回 HTTP `202`，host `quadletgen.com`，keyLocation `https://quadletgen.com/indexnow-key.txt`，提交 9 条 URL。
- **边缘冒烟（2026-11-12）**：`https://quadletgen.com/` 对 Googlebot、AdsBot-Google、Bingbot、OAI-SearchBot、ChatGPT-User、PerplexityBot 均为 HTTP `200`。`https://www.quadletgen.com/` 返回 HTTP `301`，Location `https://quadletgen.com/`。线上 HTML 的 `ga4Id` 为 `G-PK7MR29S6E`，并加载 `googletagmanager.com/gtag/js`。
- **Cloudflare Zone 与邮件路由（2026-11-12）**：Zone `8abf0febaad1c30746ddce02a50a660f`（`quadletgen.com`）状态 `active`。Email Routing `enabled: true`，`status: ready`。`hello@quadletgen.com` 与 `privacy@quadletgen.com` 均转发到 `liqi199315@gmail.com`。MX、SPF、DKIM 已锁定，并有 `_dmarc` TXT。
- **共享统计登记（2026-11-12）**：`../../40_shared/analytics-sites.yaml` 的 `composetoquadlet` 已登记。`ga4_property_id: "564011383"`，Measurement ID `G-PK7MR29S6E`，`gsc_site: "sc-domain:quadletgen.com"`，`bing_site_url: https://quadletgen.com/`，`site_url: https://quadletgen.com/`。
- **Bing Webmaster（2026-11-12）**：`IsVerified: true`（Cloudflare 未代理的 `verify.bing.com` CNAME）。Sitemap `https://quadletgen.com/sitemap-index.xml` 已通过 `SubmitFeed` 提交。
- **报表脚本（2026-11-12）**：`ga4-report.mjs`、`gsc-report.mjs`、`bing-report.mjs`、`analytics-registry.test.mjs` 均退出码 `0`。GitHub 仓库当时仍为私有：`https://github.com/liqi199315/compose-to-quadlet`。这是 2026-11-12 的历史，不是当前状态。

## 已就绪准产资产清单
- **多模式转换引擎与类型契约（`src/lib/`）**：支持 `compose-yaml` 与 `docker-run` / `podman-run` 输入解析，`rootless` / `rootful` 安装目录切换，`none` / `shared-z` / `private-Z` SELinux 卷重打标，自动合成共享 `.network` 单元解决容器间 DNS 解析（`podlet#190`），敏感环境变量分离至 `.env`，以及纯前端 PKZIP 归档打包。
- **`depends_on.condition` 映射与跳过清单（2026-11-15）**：数组形式与 `service_started` 只生成启动顺序（`After=` + `Requires=`，`required: false` 时为 `Wants=`）。`service_healthy` 仅在依赖项有可用 `healthcheck.test` 时给依赖单元加 `Notify=healthy`；没有健康检查、`service_completed_successfully`、未知或非法 condition、缺失依赖目标、非法 `depends_on` 形态都会带稳定 `code` 与 `impact: skipped/degraded`。这些条目同时显示在工作台 `dependency-skip-list`，并写入 ZIP 内 `README.txt`。同一依赖被 `service_started` 与 `service_healthy` 混用时按 degraded 提示 `Notify=healthy` 更严格。
- **21 个静态内容路由（18 个工具页 + 3 个 E-E-A-T 信任与合规页）**：
  1. `/`（Docker Compose to Quadlet 主工作台）
  2. `/podman-quadlet-generator/`（Podman Quadlet 生成器与 AutoUpdate 预设）
  3. `/docker-run-to-quadlet-converter/`（Docker Run / Podman Run 转 Quadlet 转换器）
  4. `/rootless-quadlet-selinux-volume-generator/`（Rootless Quadlet SELinux `:z` / `:Z` 卷生成器）
  5. `/immich-nextcloud-vaultwarden-quadlet-templates/`（Immich / Nextcloud / Vaultwarden 多容器模板）
  6. `/podlet-online-multi-container-network-packager/`（免装 Rust CLI 的在线多容器网络与 ZIP 打包器）
  7. `/quadlet-depends-on-healthcheck/`（`depends_on` `service_healthy` 到 `Notify=healthy`）
  8. `/quadlet-not-starting-on-boot/`（rootless `WantedBy=default.target` 与 linger）
  9. `/podman-pihole-quadlet/`（rootless Pi-hole，端口 53）
  10. `/jellyfin-podman-quadlet/`（既有 Jellyfin docker run 模板，`/dev/dri`）
  11. `/quadlet-vs-docker-compose/`（同一栈对照并链到以上四页）
  12. `/podman-quadlet-secrets-management/`（Podman Quadlet Secret 凭据与加密管理）
  13. `/debug-podman-quadlet-systemd-errors/`（Quadlet 5 级排障诊断决策树与 dryrun 日志排查）
  14. `/traefik-podman-quadlet-reverse-proxy/`（Traefik v3 配合 Rootless Podman Socket 与自动 SSL）
  15. `/rootless-podman-quadlet-permissions-keep-id/`（Rootless 卷权限、UserNS=keep-id 与 subuid 映射）
  16. `/systemd-quadlet-resource-limits-hardening/`（cgroup v2 资源限额 MemoryMax/CPUQuota 与服务安全沙箱）
  17. `/docker-compose-to-podman-quadlet-migration-guide/`（生产迁移白皮书、卷 tar 流式迁移与 Ansible 自动化）
  18. `/docker-compose-volumes-to-quadlet/`（Compose volumes 短语法与长语法到 Volume= 和 .volume）
  19. `/about/`（Podman 4.4+/5.x `podman-system-generator` 规范对齐说明、共享 `.network` 解决 `podlet#190` 跨容器 DNS 原理、100% 本地内存运行架构、非官方声明与 `hello@quadletgen.com` 联系入口）
  20. `/privacy/`（`docker-compose.yml` 与密钥零上传承诺、匿名化 GA4 事件策略、GDPR 与 CCPA/CPRA 权利说明）
  21. `/terms/`（MIT 开源使用条款、上线前测试环境审查 systemd 单元与 SELinux 标签的操作员责任、Linux VPS `rel="sponsored"` 联盟披露规范）
- **全套技术 SEO 与安全静态产物**：站点图标（`favicon.svg`、`favicon-32.png`、`icon-192.png`、`icon-512.png`、`apple-touch-icon.png`，PWA manifest 与结构化数据 logo 已引用）、`404.html`、`sitemap-index.xml`、`robots.txt`、`llms.txt`、`_headers`（含 `workers.dev` 与 `pages.dev` 预览域名 `X-Robots-Tag: noindex` 防串台头）、`og-image.svg`、`og-image.png`（1200x630 栅格化社交浏览卡片）、`github-social-preview.png`（1280x640 GitHub 社交预览卡片）、`site.webmanifest`、`indexnow-key.txt` 以及 `c9d2e4f73a814b629d4c35e8f2a16c53.txt` 双重 IndexNow 探测校验文件。
- **独立 Node ESM CLI 与完整测试套件（`bin/compose-to-quadlet.mjs`、`tests/cli.test.ts`）**：通过 esbuild 独立打包 `src/cli.ts`，支持 `--input`、`--run`、`--stack`、`--scope`、`--selinux`、`--out-dir`、`--stdout`、`--zip` 与 `--help`（指向 `https://quadletgen.com`），并通过 Vitest 14 项端到端 CLI 测试覆盖。CLI `--input` 会读取 Compose 同目录的相对 `env_file` 并复制进 `--out-dir`；浏览器端不读取本地文件，改为 `env-file-not-bundled` 警告并写入 ZIP `README.txt` 待建清单。
- **转换降级警告（2026-11-24）**：`ConversionWarning` 新增稳定 code `env-file-not-bundled`、`env-file-name-conflict`、`secrets-env-file-renamed`、`unresolved-variable`（`impact: degraded`）。`--extract-secrets` 默认写入 `<stack>.env`；仅当同名 `<stack>.env` 已被 `env_file` 引用时，才改写到 `<stack>.secrets.env` 以免覆盖该用户文件，未被 `env_file` 引用的同名文件不参与冲突判断；`${VAR}` 残留逐行提示需在目标机 `.env` 提供，转换器不猜值，扫描范围同时覆盖容器单元正文和被提取进 secrets env 文件的值；`/etc`、`/usr`、`/proc`、`/sys`、`/dev` 下系统 bind mount 不再自动追加 `z`/`Z`。
- **全套发布工具包（`LAUNCH_KIT.md`）与 GitHub 准产 `README.md`**：包含 X 25 秒视频分镜与发帖话术、3 条布尔痛点搜索词与价值优先回复模板、Hacker News Show HN 事实备忘、Reddit（r/podman、r/selfhosted、r/linuxadmin）发帖模板、Console.dev 投稿草案及 upstream podlet#190 技术规避评论模版。
- **隐私安全 GA4 漏斗埋点（`BaseLayout.astro`、`src/lib/analytics.ts`）**：基于 `window.dataLayer` 本地队列记录 `config` 与脱敏导出事件（`quadlet_export`），过滤 YAML/凭据参数；在 `127.0.0.1` / `localhost` 下零外网脚本请求。
- **升级版构建后 SEO 门禁（`scripts/seo-preflight.mjs`）**：默认源站 `https://quadletgen.com`，校验全部 21 个内容路由与 12 个静态附属文件（含 `release.json`）、`og-image.png`（>5KB 且校验 PNG 魔数）、`github-social-preview.png`、双重 IndexNow 密钥文件、`og:image` 指向 `/og-image.png`、`_headers` 中的 `noindex` 防护、唯一 `<title>` / `<meta name="description">`、`<link rel="canonical">`、JSON-LD（全部 21 页含 `Organization` + `BreadcrumbList`，18 个工具页含 `WebApplication` + `FAQPage`）、全站内链可达性，以及零残留占位符与零长破折号。
- **Playwright 8 用例端到端套件（`tests/e2e/quadlet.spec.ts`）**：保留原有 6 条，新增长尾五页可转换、`quadlet_export` 与 `375x812` 零横向溢出校验，以及 `depends_on` 未完全映射项在 `dependency-skip-list` 与下载 ZIP 内 `README.txt` 的可见性。
- **上线执行手册（`LAUNCH_CHECKLIST.md`）**：涵盖 `quadletgen.com` 注册、Cloudflare Workers 部署、GA4 / GSC / Bing 接入、21 路由 IndexNow 补推，以及 DigitalOcean / Vultr 联盟账号申请与合规接入步骤（已同步至 21 路由口径；历史 IndexNow 仅推送过 9 条与 14 条，待补推全量 21 条）。
- **发布清单（`release.json`）**：`npm run build` 在 `astro build` 之后执行 `npm run release:manifest`，写入 `dist/release.json`（`project`、`siteUrl`、`routeCount`、`routes` 必须与 `sitemap-0.xml` 一致）。`npm run release:check` 对照线上 sitemap；线上尚无该文件时状态为 `pending_live_manifest`，不能当作线上 commit 已证明。

## 等待站长完成的清单（`[人工]`）
1. **文档推送与 IndexNow 补推授权（预估 2 分钟）**：`57fb142`、`b664a18`（Secrets 切片）与 `4d21618`（Vultr 推荐卡）已上线至 `https://quadletgen.com`；待授权将本次文档收口提交 `git push origin main`，并决定是否对 `b664a18` / `4d21618` 更新页补推 IndexNow。
2. **2026-11-30 D7 闸门复盘与标题实验观察（预估 15 分钟）**：核查 `hello@quadletgen.com`、GitHub Discussions `#30353`、HN `50624636` 反馈与近期 GA4/GSC 数据；`/quadlet-vs-docker-compose/` 28 天标题实验持续至 `2027-01-07`。
3. **P2-1（联盟账号后续，按需）**：Vultr 推荐卡（`https://www.vultr.com/?ref=9942674`）已于 `4d21618` 上线；DigitalOcean 推广链接按需补充，Hetzner Cloud 自助推荐计划已停，保持无联盟链接。
4. **社区分发后续（预估 40 分钟）**：按 `LAUNCH_KIT.md` 评估后续合规渠道（GitHub Discussions `#30353` 与 Show HN `50624636` 已于 2026-11-24 发布；Reddit 当前无可用老号继续暂停）。

## 下一步第一动作
- `[协作]`：待站长授权后推送本次文档收口提交（`git push origin main`）并按需补推 IndexNow；`2027-01-07` 到期后复盘 `/quadlet-vs-docker-compose/` 28 天标题实验。线上当前为 `4d21618`（21 路由，`G-PK7MR29S6E`），`2026-12-08` 已补推 21 条路由 IndexNow。

## 行动记录
- `2026-11-17` `[AI]`：完成存量 6 个核心页增厚与 6 个高意图长尾子页面扩充。在 `src/lib/route-presets.ts` 为 `/` 及前 5 个核心预设页补齐 800+ 词深度 `guideSections` 与静态输入/输出样例；在 `src/lib/longtail-presets.ts` 与 `src/lib/sample-templates.ts` 新增 6 个深度子页面（`/podman-quadlet-secrets-management/`、`/debug-podman-quadlet-systemd-errors/`、`/traefik-podman-quadlet-reverse-proxy/`、`/rootless-podman-quadlet-permissions-keep-id/`、`/systemd-quadlet-resource-limits-hardening/`、`/docker-compose-to-podman-quadlet-migration-guide/`）；`src/pages/index.astro` 同步支持预渲染样例与深度指南；`tests/e2e/quadlet.spec.ts` 覆盖全部 11 个长尾路由及移动端 375 视口；全站静态路由扩充至 20 条；`npm run verify:all` 退出码 `0`（Vitest 52/52、20 路由 SEO 门禁 `ok: true`、Playwright 8/8 全过）。未 push，未部署。
- `2026-11-24` `[AI]`：修复 4 个可复现转换缺陷（`src/lib/quadlet-engine.ts`、`src/cli.ts`、`src/lib/zip-packager.ts`、`src/components/QuadletWorkbench.astro`）：`env_file` 随包与缺文件告警、`--extract-secrets` 冲突改名、`${VAR}` 残留告警、系统 bind mount 跳过 SELinux 自动重打标。独立核验发现 `extractSecretsToEnvFile` 下 `${VAR}` 漏报：被提取进 `<stack>.env` 的密钥值不再出现在容器单元正文，扫描因此为空。返工在提取前扫描 environment 值、按 key + 变量去重，浏览器与 CLI `--extract-secrets`（重新 `npm run build:cli`）均产出 `unresolved-variable` 并进入 ZIP `README.txt`；env 文件内容保持字面量，不猜值。新增引擎测试 1 项，`npm test` 68/68；`PUBLIC_SITE_URL=https://quadletgen.com PUBLIC_GA4_MEASUREMENT_ID=G-PK7MR29S6E npm run verify:all` 退出码 `0`（SEO `ok: true`，20 路由，Playwright 8/8）。本机无 podman，未做运行时验证。未 commit、未 push、未部署；并行会话的 analytics 未提交改动保持原样。证据：`/Volumes/WorkSSD/Scratch/astra-7d-sprint/slice-g-defect-fixes.md`、`/Volumes/WorkSSD/Scratch/astra-7d-sprint/slice-i-rework.md`。
- `2026-11-28` `[AI]`：实施首屏转化与核心落地页 UX 收紧优化（`src/layouts/BaseLayout.astro`、`src/pages/index.astro`、`src/pages/[preset].astro`、`src/components/QuadletWorkbench.astro`），并同步 `NOW.md`、`LAUNCH_CHECKLIST.md`、`README.md` 至 21 路由口径。导航栏从 209px 四行折叠收紧为单行 47px（5 个主入口 + `All 18 Guides` `<details>` 展开面板保留全量 18 条内链），收紧 Hero 高度并将长尾页 `provenanceNote` 下移至工作台正下方（保持可见与 E-E-A-T 完整），压缩工作台顶部工具条并将 `unit-summary-pills` 与 `systemd-commands-box` 下移至双栏编辑器下方，同时修复 `/podman-quadlet-secrets-management/` 在 375x812 视口下长指令换行导致的 `body.scrollWidth=444px` 溢出。1280x800 桌面首屏 `[data-testid="compose-input"]` 起始位置显著上移：`/` `946px -> 463px`、`/podlet-online-multi-container-network-packager/` `1020px -> 463px`、`/docker-compose-volumes-to-quadlet/` `1198.5px -> 482.3px`、`/podman-quadlet-secrets-management/` `1189.3px -> 463px`、`/jellyfin-podman-quadlet/` `1154px -> 463px`，全部核心按钮（`load-template-btn`、`copy-unit-btn`、`download-zip-btn`）与实时生成单元输出完整落入 800px 首屏。21 条冻结 `<title>` 零差异（`diffs=[]`）；`PUBLIC_SITE_URL=https://quadletgen.com PUBLIC_GA4_MEASUREMENT_ID=G-PK7MR29S6E npm run verify:all` 退出码 `0`（Vitest 69/69、SEO 21 路由 `ok: true`、Playwright 8/8）；`ui_delivery_gate.py`（`audit-assets --check-diff` 与 5 条重点路由 `check-dom` 1280x800/375x812）全部退出码 `0`（PASS）。已产出 21 路由 IndexNow dry-run 载荷与 11-30 D7 复盘检查表。未 commit、未 push、未部署。证据目录：`/Volumes/WorkSSD/Scratch/indie-3sessions-20261128/quadletgen-verify/`。


- *(更早行动记录已自动归档至 `docs/changelog/NOW-archive-*.md`)*

## 2026-12-08 盘点同步
- 现状：`main` = `origin/main` = `57fb142d7dd3533bf8a96a8c03b61bbc6bd30628`（2026-12-07），工作区干净。公开 GET `https://quadletgen.com/release.json` 的 `source.commit` 与之相同，`builtAt` `2026-12-07T06:38:20.523Z`，21 条路由。12-07 去重已在线上。
- 更正：文首「尚未提交、推送或部署」，以及「当前阶段」里线上停在 `b56aa7b`（2026-11-24），与本次核对不符。原文保留，不删改。
- 待授权：这次没有新的部署缺口。11-28 清单里的 21 条 IndexNow 是否在 12-07 部署后补推，本轮未查。D7、联盟申请和社区帖仍是站长账号动作。
- 证据：本轮 `git rev-parse HEAD`、`git status -sb`；公开 `https://quadletgen.com/release.json`。线索 `/Volumes/WorkSSD/Scratch/inventory-20261208/s4-独立站.md`。
- IndexNow：2026-12-08 经站长授权已补推全部 21 条路由（接口返回 HTTP 200，提交前线上密钥文件已核对）；收录效果未核对。覆盖上文「21 条 IndexNow 是否补推本轮未查」。
- `2026-12-10` `[AI]`: SEO title test live on /quadlet-vs-docker-compose/ only. New title: "Quadlet vs Docker Compose: Differences and Converter" (was "Podman Quadlet vs Docker Compose | Convert in Browser"). Commit 56dfb4f, 21 routes 200, GA4 present, home title unchanged. 28-day window ends 2027-01-07. Success: >=20 impressions and >=1 click; stop-loss: >=20 impressions with 0 clicks, or position worse by >=3. Small sample, directional only.

## 2026-12-15 Secrets slice
- `2026-12-15` `[AI]`：完成 `/podman-quadlet-secrets-management/` 单变量切片。转换器支持 Compose 顶层与服务级 `secrets:` 短语法及长语法（`source`/`target`/`uid`/`gid`/`mode`，`0400`、`0o400`、`"0400"` 归一为四位八进制），生成 `Secret=` 并将 `podman secret create ...` 写入降级提示、`systemd-commands-box` 与 ZIP `README.txt`；`quadlet-secrets` 模板自带 `Secret=db_password,type=mount,target=db_password,mode=0400`；修正默认 file secrets driver 为 base64 编码明文加 0600（`~/.local/share/containers/storage/secrets/filedriver/secretsdata.json`，静态加密需配置 `pass` 或 `shell` driver），补充 `Secret=` 与 `EnvironmentFile=` 对比、rootless uid/gid/mode 排障、shell-history-safe 预置与轮换流程；`BaseLayout.astro` 增加 Organization `sameAs`/`contactPoint` 与工具页 `TechArticle`；`/about/` 增加 GitHub 仓库链接与 secrets 页内链，`podman-quadlet-generator` 与 `debug-podman-quadlet-systemd-errors` 的相关卡片接入 secrets 页。21 条冻结 `seoTitle` 零差异，`/quadlet-vs-docker-compose/` 的 `seoTitle`/`metaDescription`/`h1`/`guideSections`/`faqs`/`technicalNotes` 及相关卡片未改。验证：`PUBLIC_SITE_URL=https://quadletgen.com PUBLIC_GA4_MEASUREMENT_ID=G-PK7MR29S6E npm run verify:all` 退出码 0（Vitest 72/72、`seo:check` 21 路由 `ok: true`、Playwright 8/8 含 `375x812` 无溢出），`npx tsc --noEmit` 通过。已提交 `b664a18` 并推送上线；随后于 `2026-12-16` 提交 `4d21618` 在 17 个 `[preset].astro` 指南页接入 Vultr 推荐卡并部署至 `https://quadletgen.com`。
- AdSense 延后闸门：站点上线满 90 天、近 28 天非品牌自然点击 >= 1,000 且美国流量占比 >= 30% 后再评估接入，当前保持无广告。

## 2026-12-25 Jellyfin 摘要与排错表切片
- `2026-12-25` `[AI]`：完成 `/jellyfin-podman-quadlet/` 单变量 SEO 切片（`src/lib/types.ts`、`src/pages/[preset].astro`、`src/lib/longtail-presets.ts`）。`GuideSection` 新增可选 `tables` 渲染支持（带 `overflow-x-auto` 横向滚动容器），重写 `jellyfin-podman-quadlet` 的 `metaDescription` 与 `heroSummary` 为面向搜索用户的 `/dev/dri` 硬解与 rootless 权限避坑表达，并在 `guideSections` 新增 4 项硬件转码失败自查速查表（`render`/`video` 组、`UserNS=keep-id` UID/GID、SELinux `container_use_dri_devices` 布尔值、共享媒体库 `:z` vs 私有 `:Z`）。全部 21 条冻结 `seoTitle`、锁定期路由（`/quadlet-vs-docker-compose/`、`/podman-quadlet-secrets-management/`、`/immich-nextcloud-vaultwarden-quadlet-templates/`）及 `data-testid` 契约零变更，AdSense 保持关闭。验证：`PUBLIC_SITE_URL=https://quadletgen.com PUBLIC_GA4_MEASUREMENT_ID=G-PK7MR29S6E npm run verify:all` 退出码 0（Vitest 73/73、`seo:check` 21 路由 `ok: true` / 668 内链、Playwright 8/8），`ui_delivery_gate.py check-dom`（1280x800 与 375x812 dpr1/2）`ok: true`、`scrollWidth` 分别为 `1280` / `375`，独立核验 `PASS`。
