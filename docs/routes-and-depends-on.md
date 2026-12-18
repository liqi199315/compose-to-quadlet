# compose-to-quadlet 路由清单与 `depends_on` 映射契约

## 21 条内容路由与 12 个静态辅助产物

- **18 个转换工作台路由**（`WebApplication` + `FAQPage` + `Organization` + `BreadcrumbList` JSON-LD）：
  `/`、`/podman-quadlet-generator/`、`/docker-run-to-quadlet-converter/`、`/rootless-quadlet-selinux-volume-generator/`、`/immich-nextcloud-vaultwarden-quadlet-templates/`、`/podlet-online-multi-container-network-packager/`、`/quadlet-depends-on-healthcheck/`、`/quadlet-not-starting-on-boot/`、`/podman-pihole-quadlet/`、`/jellyfin-podman-quadlet/`、`/quadlet-vs-docker-compose/`、`/podman-quadlet-secrets-management/`、`/debug-podman-quadlet-systemd-errors/`、`/traefik-podman-quadlet-reverse-proxy/`、`/rootless-podman-quadlet-permissions-keep-id/`、`/systemd-quadlet-resource-limits-hardening/`、`/docker-compose-to-podman-quadlet-migration-guide/`、`/docker-compose-volumes-to-quadlet/`。
- **3 个 E-E-A-T 信任路由**（`Organization` + `BreadcrumbList` JSON-LD）：`/about/`、`/privacy/`、`/terms/`。
- **12 个辅助静态产物**：`dist/404.html`、`sitemap-index.xml`、`robots.txt`、`llms.txt`、`_headers`、`og-image.svg`、`og-image.png`、`github-social-preview.png`、`site.webmanifest`、`indexnow-key.txt`、`c9d2e4f73a814b629d4c35e8f2a16c53.txt`、`release.json`（`project`/`siteUrl`/`routeCount`/`routes` 须与 `sitemap-0.xml` 一致）。
- **独立 CLI**：`bin/compose-to-quadlet.mjs`（`npm run build:cli` 由 `src/cli.ts` 编译，支持 `--input`、`--run`、`--stack`、`--scope`、`--selinux`、`--out-dir`、`--stdout`、`--zip`、`--help`）。

## `depends_on` 映射契约明细

- 列表格式及 `condition: service_started` 映射为 `After=` + `Requires=`（`required: false` 时用 `Wants=`），仅约束启动顺序。
- `condition: service_healthy` 仅当依赖具有有效 `healthcheck.test` 时才生成 `Notify=healthy`；缺失时省略该标志并只保留 `After=` + `Requires=`（调用方可能先于依赖就绪启动）。
- `condition: service_completed_successfully` 无对应 Quadlet 键；生成的 `After=`/`Requires=` 不等待退出码，一次性 init 单元须手工加 `Type=oneshot` 与 `RemainAfterExit=yes`。
- 同一依赖同时存在 `service_started` 与 `service_healthy` 调用方时，`Notify=healthy` 会延迟所有调用方，须报降级而非宣称完全等价 Compose。
- 未知/畸形条件回退 `service_started`，非法 `depends_on` 结构丢弃并给显式警告；每个跳过或降级条件在 `ConversionWarning` 中带稳定 `code` 与 `impact`（`skipped` / `degraded`），渲染到 `dependency-skip-list` 并写入 ZIP 内 `README.txt`。严禁将 `After=` / `Requires=` 描述为健康或完成保证。
