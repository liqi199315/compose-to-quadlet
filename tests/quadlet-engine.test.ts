import { describe, expect, it } from 'vitest';
import { convertToQuadlet, qualifyImageName } from '../src/lib/quadlet-engine';
import { SAMPLE_TEMPLATES } from '../src/lib/sample-templates';
import type { QuadletConvertOptions, SampleTemplateId } from '../src/lib/types';
import {
	buildExportEntries,
	buildZipArchive,
	computeCrc32,
	formatDependencySkipReport,
} from '../src/lib/zip-packager';

const DEFAULT_OPTIONS: QuadletConvertOptions = {
	stackName: 'demo',
	installScope: 'rootless',
	selinuxMode: 'none',
	enableAutoUpdate: false,
	generateSharedNetwork: true,
	extractSecretsToEnvFile: false,
};

describe('convertToQuadlet Compose conversion', () => {
	it('converts a multi-service Compose stack into container, network, and volume Quadlet units', () => {
		const yaml = `
services:
  api:
    image: node:22-alpine
    working_dir: /app
    command: ["node", "index.js"]
    ports:
      - "8080:3000"
    environment:
      NODE_ENV: production
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped
  db:
    image: postgres:16
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      retries: 5
    restart: always
volumes:
  db-data:
`;
		const res = convertToQuadlet(yaml, { ...DEFAULT_OPTIONS, stackName: 'billing' });
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		expect(res.inputMode).toBe('compose-yaml');
		expect(res.serviceCount).toBe(2);

		const apiFile = res.files.find((f) => f.filename === 'api.container');
		const dbFile = res.files.find((f) => f.filename === 'db.container');
		const netFile = res.files.find((f) => f.filename === 'billing.network');
		const volFile = res.files.find((f) => f.filename === 'db-data.volume');

		expect(apiFile).toBeDefined();
		expect(dbFile).toBeDefined();
		expect(netFile).toBeDefined();
		expect(volFile).toBeDefined();

		expect(apiFile!.content).toContain('[Unit]');
		expect(apiFile!.content).toContain('After=db.service');
		expect(apiFile!.content).toContain('Requires=db.service');
		expect(apiFile!.content).toContain('[Container]');
		expect(apiFile!.content).toContain('Image=docker.io/library/node:22-alpine');
		expect(apiFile!.content).toContain('WorkingDir=/app');
		expect(apiFile!.content).toContain('Exec=node index.js');
		expect(apiFile!.content).toContain('PublishPort=8080:3000');
		expect(apiFile!.content).toContain('Restart=always');
		expect(apiFile!.content).toContain('WantedBy=default.target');

		expect(dbFile!.content).toContain('Image=docker.io/library/postgres:16');
		expect(dbFile!.content).toContain('Volume=db-data.volume:/var/lib/postgresql/data');
		expect(dbFile!.content).toContain('HealthCmd=pg_isready -U postgres');
		expect(dbFile!.content).toContain('HealthInterval=10s');
		expect(dbFile!.content).toContain('HealthRetries=5');
		expect(dbFile!.content).toContain('Notify=healthy');
		expect(apiFile!.content).not.toContain('Notify=healthy');
	});

	it('emits shared .network unit and service network wiring for >=2 services (podlet#190 fix)', () => {
		const yaml = `
services:
  frontend:
    image: nginx:alpine
  backend:
    image: python:3.12-slim
`;
		const withNet = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			stackName: 'portal',
			generateSharedNetwork: true,
		});
		expect(withNet.ok).toBe(true);
		if (!withNet.ok) return;

		const netUnit = withNet.files.find((f) => f.unitType === 'network');
		expect(netUnit).toBeDefined();
		expect(netUnit!.filename).toBe('portal.network');
		expect(netUnit!.content).toContain('[Network]\nNetworkName=portal');

		for (const container of withNet.files.filter((f) => f.unitType === 'container')) {
			expect(container.content).toContain('Network=portal.network');
			expect(container.content).toContain('After=portal-network.service');
		}

		const withoutNet = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			stackName: 'portal',
			generateSharedNetwork: false,
		});
		expect(withoutNet.ok).toBe(true);
		if (!withoutNet.ok) return;
		expect(withoutNet.files.find((f) => f.unitType === 'network')).toBeUndefined();
	});

	it('emits shared .network unit for a single service when explicit networks are declared', () => {
		const yaml = `
services:
  worker:
    image: redis:7
    networks:
      - appnet
networks:
  appnet:
`;
		const res = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			stackName: 'queue',
			generateSharedNetwork: true,
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		expect(res.files.some((f) => f.filename === 'queue.network')).toBe(true);
		const worker = res.files.find((f) => f.filename === 'worker.container')!;
		expect(worker.content).toContain('Network=queue.network');
		expect(worker.content).toContain('After=queue-network.service');
	});

	it('maps array-form depends_on into After and Requires directives', () => {
		const yaml = `
services:
  app:
    image: busybox:latest
    depends_on:
      - cache
      - search
  cache:
    image: redis:7
  search:
    image: typesense/typesense:27.1
`;
		const res = convertToQuadlet(yaml, DEFAULT_OPTIONS);
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const appUnit = res.files.find((f) => f.filename === 'app.container')!;
		expect(appUnit.content).toContain('After=cache.service');
		expect(appUnit.content).toContain('Requires=cache.service');
		expect(appUnit.content).toContain('After=search.service');
		expect(appUnit.content).toContain('Requires=search.service');
		expect(appUnit.content).not.toContain('Notify=healthy');
	});

	it('sets Notify=healthy only on dependencies waited on with service_healthy', () => {
		const res = convertToQuadlet(SAMPLE_TEMPLATES['web-postgres-redis'].content, {
			...DEFAULT_OPTIONS,
			stackName: 'webapp',
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const web = res.files.find((f) => f.filename === 'web.container')!;
		const postgres = res.files.find((f) => f.filename === 'postgres.container')!;
		const redis = res.files.find((f) => f.filename === 'redis.container')!;
		expect(web.content).toContain('After=postgres.service');
		expect(web.content).toContain('Requires=postgres.service');
		expect(web.content).toContain('After=redis.service');
		expect(postgres.content).toContain('Notify=healthy');
		expect(postgres.content).toContain('HealthCmd=pg_isready -U appuser -d appdb');
		expect(redis.content).toContain('HealthCmd=redis-cli ping');
		expect(redis.content).not.toContain('Notify=healthy');
	});

	it('omits Notify=healthy and warns when service_healthy has no healthcheck', () => {
		const yaml = `
services:
  api:
    image: nginx:alpine
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:16
`;
		const res = convertToQuadlet(yaml, DEFAULT_OPTIONS);
		expect(res.ok).toBe(true);
		if (!res.ok) return;
		const db = res.files.find((f) => f.filename === 'db.container')!;
		expect(db.content).not.toContain('Notify=healthy');
		const warning = res.warnings.find(
			(w) => w.service === 'api' && w.field === 'depends_on.db.condition',
		);
		expect(warning).toBeDefined();
		expect(warning?.code).toBe('depends_on.service_healthy.missing_healthcheck');
		expect(warning?.impact).toBe('skipped');
		expect(warning?.message).toContain('db');
		expect(warning?.message).toContain('no usable healthcheck.test');
	});

	it('maps required: false to Wants= and warns on service_completed_successfully', () => {
		const yaml = `
services:
  app:
    image: busybox:latest
    depends_on:
      init:
        condition: service_completed_successfully
        required: false
  init:
    image: busybox:latest
    command: ["true"]
`;
		const res = convertToQuadlet(yaml, DEFAULT_OPTIONS);
		expect(res.ok).toBe(true);
		if (!res.ok) return;
		const app = res.files.find((f) => f.filename === 'app.container')!;
		expect(app.content).toContain('After=init.service');
		expect(app.content).toContain('Wants=init.service');
		expect(app.content).not.toContain('Requires=init.service');
		expect(res.warnings.some((w) => w.message.includes('service_completed_successfully'))).toBe(true);
		expect(res.warnings.some((w) => w.message.includes('required: false'))).toBe(true);
	});

	it('applies SELinux :z and :Z volume flags without duplicating existing labels', () => {
		const yaml = `
services:
  storage:
    image: alpine:3.20
    volumes:
      - /srv/rw:/data
      - /srv/ro:/config:ro
      - /srv/already-shared:/shared:z
      - /srv/already-private:/private:ro,Z
      - /etc/localtime:/etc/localtime:ro
      - /etc/timezone:/etc/timezone:ro
      - /usr/share/zoneinfo:/usr/share/zoneinfo:ro
      - named-vol:/var/lib/named
volumes:
  named-vol:
`;
		const sharedRes = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			selinuxMode: 'shared-z',
		});
		expect(sharedRes.ok).toBe(true);
		if (!sharedRes.ok) return;

		const sharedContent = sharedRes.files[0]!.content;
		expect(sharedContent).toContain('Volume=/srv/rw:/data:z');
		expect(sharedContent).toContain('Volume=/srv/ro:/config:ro,z');
		expect(sharedContent).toContain('Volume=/srv/already-shared:/shared:z');
		expect(sharedContent).toContain('Volume=/srv/already-private:/private:ro,Z');
		expect(sharedContent).toContain('Volume=/etc/localtime:/etc/localtime:ro');
		expect(sharedContent).toContain('Volume=/etc/timezone:/etc/timezone:ro');
		expect(sharedContent).toContain('Volume=/usr/share/zoneinfo:/usr/share/zoneinfo:ro');
		expect(sharedContent).not.toContain('/etc/localtime:/etc/localtime:ro,z');
		expect(sharedContent).not.toContain('/usr/share/zoneinfo:/usr/share/zoneinfo:ro,z');
		expect(sharedContent).toContain('Volume=named-vol.volume:/var/lib/named:z');

		const privateRes = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			selinuxMode: 'private-Z',
		});
		expect(privateRes.ok).toBe(true);
		if (!privateRes.ok) return;

		const privateContent = privateRes.files[0]!.content;
		expect(privateContent).toContain('Volume=/srv/rw:/data:Z');
		expect(privateContent).toContain('Volume=/srv/ro:/config:ro,Z');
		expect(privateContent).toContain('Volume=/srv/already-shared:/shared:z');
		expect(privateContent).toContain('Volume=/srv/already-private:/private:ro,Z');
		expect(privateContent).toContain('Volume=/etc/localtime:/etc/localtime:ro');
		expect(privateContent).not.toContain('/etc/localtime:/etc/localtime:ro,Z');
		expect(privateContent).toContain('Volume=named-vol.volume:/var/lib/named:Z');
	});

	it('extracts sensitive env keys into <stackName>.env for both rootless and rootful scopes', () => {
		const yaml = `
services:
  auth:
    image: postgres:16
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: top-secret-db-password
      JWT_SECRET: jwt-signing-value
      API_TOKEN: token-123
      STRIPE_API_KEY: sk_test_abc
      SIGNING_KEY: rsa-private
      TZ: Asia/Tokyo
`;
		const rootlessRes = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			stackName: 'vault',
			installScope: 'rootless',
			extractSecretsToEnvFile: true,
		});
		expect(rootlessRes.ok).toBe(true);
		if (!rootlessRes.ok) return;

		const containerFile = rootlessRes.files.find((f) => f.filename === 'auth.container')!;
		const envFile = rootlessRes.files.find((f) => f.unitType === 'env')!;

		expect(envFile.filename).toBe('vault.env');
		expect(envFile.installPath).toBe('~/.config/containers/systemd/vault.env');
		expect(envFile.content).toContain('POSTGRES_PASSWORD=top-secret-db-password');
		expect(envFile.content).toContain('JWT_SECRET=jwt-signing-value');
		expect(envFile.content).toContain('API_TOKEN=token-123');
		expect(envFile.content).toContain('STRIPE_API_KEY=sk_test_abc');
		expect(envFile.content).toContain('SIGNING_KEY=rsa-private');
		expect(envFile.content).not.toContain('POSTGRES_USER');

		expect(containerFile.content).toContain(
			'EnvironmentFile=%h/.config/containers/systemd/vault.env',
		);
		expect(containerFile.content).toContain('Environment=POSTGRES_USER=admin');
		expect(containerFile.content).toContain('Environment=TZ=Asia/Tokyo');
		expect(containerFile.content).not.toContain('top-secret-db-password');

		const rootfulRes = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			stackName: 'vault',
			installScope: 'rootful',
			extractSecretsToEnvFile: true,
		});
		expect(rootfulRes.ok).toBe(true);
		if (!rootfulRes.ok) return;

		const rootfulContainer = rootfulRes.files.find((f) => f.filename === 'auth.container')!;
		expect(rootfulContainer.content).toContain(
			'EnvironmentFile=/etc/containers/systemd/vault.env',
		);
		expect(rootfulContainer.content).toContain('WantedBy=multi-user.target');
		expect(rootfulContainer.installPath).toBe('/etc/containers/systemd/auth.container');
		expect(
			rootfulRes.systemdCommands.some((cmd) =>
				cmd.includes('sudo systemctl daemon-reload && sudo systemctl start auth.service'),
			),
		).toBe(true);
	});

	it('warns without fabricating content when env_file is not bundled', () => {
		const yaml = `
services:
  app:
    image: nextcloud:30-apache
    env_file:
      - db.env
`;
		const res = convertToQuadlet(yaml, { ...DEFAULT_OPTIONS, stackName: 'cloud' });
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		expect(res.files.some((f) => f.filename === 'db.env')).toBe(false);
		const app = res.files.find((f) => f.filename === 'app.container')!;
		expect(app.content).toContain('EnvironmentFile=db.env');

		const warning = res.warnings.find((w) => w.code === 'env-file-not-bundled');
		expect(warning).toBeDefined();
		expect(warning?.impact).toBe('degraded');
		expect(warning?.message).toContain('db.env');
		expect(warning?.message).toContain('app');
	});

	it('bundles env_file content through a resolver and points EnvironmentFile at the copied file', () => {
		const yaml = `
services:
  app:
    image: nextcloud:30-apache
    env_file:
      - config/db.env
`;
		const res = convertToQuadlet(yaml, { ...DEFAULT_OPTIONS, stackName: 'cloud' }, (envPath) =>
			envPath === 'config/db.env' ? 'DB_PASSWORD=from-disk\n' : null,
		);
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const bundled = res.files.find((f) => f.filename === 'db.env')!;
		expect(bundled).toBeDefined();
		expect(bundled.unitType).toBe('env');
		expect(bundled.content).toBe('DB_PASSWORD=from-disk\n');

		const app = res.files.find((f) => f.filename === 'app.container')!;
		expect(app.content).toContain('EnvironmentFile=db.env');
		expect(res.warnings.some((w) => w.code === 'env-file-not-bundled')).toBe(false);
	});

	it('renames the extracted secrets file when env_file already uses <stack>.env', () => {
		const yaml = `
services:
  app:
    image: demo:1
    env_file: [demo.env]
    environment:
      API_TOKEN: change-me
      APP_MODE: production
`;
		const res = convertToQuadlet(
			yaml,
			{ ...DEFAULT_OPTIONS, stackName: 'demo', extractSecretsToEnvFile: true },
			(envPath) =>
				envPath === 'demo.env' ? 'APP_MODE=production\nPUBLIC_URL=https://demo.example.com\n' : null,
		);
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const originalEnv = res.files.find((f) => f.unitType === 'env' && f.filename === 'demo.env')!;
		expect(originalEnv).toBeDefined();
		expect(originalEnv.content).toContain('APP_MODE=production');
		expect(originalEnv.content).not.toContain('API_TOKEN');

		const secrets = res.files.find((f) => f.filename === 'demo.secrets.env')!;
		expect(secrets).toBeDefined();
		expect(secrets.content).toBe('API_TOKEN=change-me\n');

		const warning = res.warnings.find((w) => w.code === 'secrets-env-file-renamed');
		expect(warning).toBeDefined();
		expect(warning?.impact).toBe('degraded');
		expect(warning?.message).toContain('demo.secrets.env');

		const app = res.files.find((f) => f.filename === 'app.container')!;
		expect(app.content).toContain('EnvironmentFile=demo.env');
		expect(app.content).toContain(
			'EnvironmentFile=%h/.config/containers/systemd/demo.secrets.env',
		);

		const browserRes = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			stackName: 'demo',
			extractSecretsToEnvFile: true,
		});
		expect(browserRes.ok).toBe(true);
		if (!browserRes.ok) return;
		expect(browserRes.files.some((f) => f.filename === 'demo.env')).toBe(false);
		expect(browserRes.files.some((f) => f.filename === 'demo.secrets.env')).toBe(true);
		expect(browserRes.warnings.some((w) => w.code === 'secrets-env-file-renamed')).toBe(true);
	});

	it('warns for every generated unit line that still contains an unresolved Compose variable', () => {
		const yaml = `
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_PASSWORD: \${DB_PASSWORD}
      POSTGRES_DB: \${DB_NAME:-immich}
    volumes:
      - \${DB_DATA_LOCATION}:/var/lib/postgresql/data
`;
		const res = convertToQuadlet(yaml, { ...DEFAULT_OPTIONS, stackName: 'interp' });
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const unresolved = res.warnings.filter((w) => w.code === 'unresolved-variable');
		expect(unresolved.length).toBeGreaterThanOrEqual(3);
		for (const warning of unresolved) {
			expect(warning.impact).toBe('degraded');
			expect(warning.service).toBe('db');
			expect(warning.message).toContain('.env');
		}

		const db = res.files.find((f) => f.filename === 'db.container')!;
		expect(db.content).toContain('Environment=POSTGRES_PASSWORD=${DB_PASSWORD}');
		expect(db.content).toContain('Volume=${DB_DATA_LOCATION}:/var/lib/postgresql/data');
	});

	it('warns for unresolved Compose variables that move into the extracted secrets env file', () => {
		const yaml = `
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_PASSWORD: \${DB_PASSWORD}
      POSTGRES_DB: immich
`;
		const res = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			stackName: 'secrets',
			extractSecretsToEnvFile: true,
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const secrets = res.files.find((f) => f.filename === 'secrets.env')!;
		expect(secrets).toBeDefined();
		expect(secrets.content).toBe('POSTGRES_PASSWORD=${DB_PASSWORD}\n');

		const unresolved = res.warnings.filter((w) => w.code === 'unresolved-variable');
		expect(unresolved).toHaveLength(1);
		expect(unresolved[0].service).toBe('db');
		expect(unresolved[0].field).toBe('POSTGRES_PASSWORD');
		expect(unresolved[0].impact).toBe('degraded');
		expect(unresolved[0].message).toContain('secrets.env');
		expect(unresolved[0].message).toContain('${DB_PASSWORD}');

		const db = res.files.find((f) => f.filename === 'db.container')!;
		expect(db.content).toContain('EnvironmentFile=%h/.config/containers/systemd/secrets.env');
		expect(db.content).not.toContain('POSTGRES_PASSWORD');
	});

	it('qualifies bare and namespace short image names while preserving explicit registries', () => {
		expect(qualifyImageName('postgres:16')).toBe('docker.io/library/postgres:16');
		expect(qualifyImageName('redis')).toBe('docker.io/library/redis');
		expect(qualifyImageName('vaultwarden/server:latest')).toBe(
			'docker.io/vaultwarden/server:latest',
		);
		expect(qualifyImageName('ghcr.io/immich-app/immich-server:release')).toBe(
			'ghcr.io/immich-app/immich-server:release',
		);
		expect(qualifyImageName('quay.io/prometheus/node-exporter:v1.8.2')).toBe(
			'quay.io/prometheus/node-exporter:v1.8.2',
		);
		expect(qualifyImageName('localhost:5000/internal-api:1.0')).toBe(
			'localhost:5000/internal-api:1.0',
		);
		expect(qualifyImageName('localhost/my-build:latest')).toBe('localhost/my-build:latest');
	});

	it('toggles AutoUpdate=registry and maps restart policies accurately', () => {
		const yaml = `
services:
  onfail:
    image: alpine:3.20
    restart: on-failure
  norestart:
    image: alpine:3.20
    restart: "no"
`;
		const res = convertToQuadlet(yaml, {
			...DEFAULT_OPTIONS,
			enableAutoUpdate: true,
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const onfail = res.files.find((f) => f.filename === 'onfail.container')!;
		const norestart = res.files.find((f) => f.filename === 'norestart.container')!;

		expect(onfail.content).toContain('AutoUpdate=registry');
		expect(onfail.content).toContain('Restart=on-failure');
		expect(norestart.content).toContain('Restart=no');
	});

	it('records actionable warnings for unsupported Compose fields like build and deploy.replicas', () => {
		const yaml = `
services:
  custom-api:
    build:
      context: ./backend
      dockerfile: Dockerfile
    deploy:
      replicas: 3
    ports:
      - "4000:4000"
`;
		const res = convertToQuadlet(yaml, { ...DEFAULT_OPTIONS, stackName: 'custom' });
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const fields = res.warnings.map((w) => w.field);
		expect(fields).toContain('build');
		expect(fields).toContain('deploy.replicas');
		expect(res.files[0]!.content).toContain('Image=localhost/custom-custom-api:latest');
	});

	it('preserves octal secret permissions through YAML aliases', () => {
		const yaml = `
x-private: &private 0400
x-token: &token { source: token, mode: 0440 }
services:
  web:
    image: nginx
    secrets:
      - source: key
        mode: *private
      - *token
`;
		const res = convertToQuadlet(yaml, DEFAULT_OPTIONS);
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const web = res.files.find((file) => file.filename === 'web.container')!;
		expect(web.content).toContain('Secret=key,type=mount,mode=0400');
		expect(web.content).toContain('Secret=token,type=mount,mode=0440');
	});

	it('preserves secret modes with aliased keys and uses the preceding anchor definition', () => {
		const yaml = `
x-name: &service web
x-mode-key: &key mode
x-owner: &permissions 0400
services:
  *service :
    image: nginx
    secrets:
      - source: owner
        mode: *permissions
      - source: group
        mode: &permissions 0440
      - source: shared
        *key : *permissions
`;
		const res = convertToQuadlet(yaml, DEFAULT_OPTIONS);
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const web = res.files.find((file) => file.filename === 'web.container')!;
		expect(web.content).toContain('Secret=owner,type=mount,mode=0400');
		expect(web.content).toContain('Secret=group,type=mount,mode=0440');
		expect(web.content).toContain('Secret=shared,type=mount,mode=0440');
	});

	it('emits Secret= directives for Compose secrets short and long syntax with provisioning guidance', () => {
		const yaml = `
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password
  api:
    image: node:22-alpine
    secrets:
      - source: api_token
        target: api_token
        uid: 1001
        gid: 1001
        mode: "0400"
      - source: db_password
        target: /run/secrets/custom_db
  worker:
    image: busybox:1.36
    secrets:
      - source: api_token
        mode: 0400
      - source: mode_octal
        mode: 0o400
      - source: mode_plain
        mode: 400
secrets:
  db_password:
    external: true
  api_token:
    file: ./api_token.txt
  mode_octal: {}
`;
		const res = convertToQuadlet(yaml, { ...DEFAULT_OPTIONS, stackName: 'secure' });
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const db = res.files.find((f) => f.filename === 'db.container')!;
		expect(db.content).toContain('\nSecret=db_password\n');
		expect(db.content).toContain('Environment=POSTGRES_PASSWORD_FILE=/run/secrets/db_password');

		const api = res.files.find((f) => f.filename === 'api.container')!;
		expect(api.content).toContain(
			'Secret=api_token,type=mount,target=api_token,uid=1001,gid=1001,mode=0400',
		);
		expect(api.content).toContain(
			'Secret=db_password,type=mount,target=/run/secrets/custom_db',
		);

		const worker = res.files.find((f) => f.filename === 'worker.container')!;
		expect(worker.content).toContain('Secret=api_token,type=mount,mode=0400');
		expect(worker.content).toContain('Secret=mode_octal,type=mount,mode=0400');
		expect(worker.content).toContain('Secret=mode_plain,type=mount,mode=0400');

		const secretWarnings = res.warnings.filter((w) => w.code === 'secrets-provisioning');
		expect(secretWarnings.map((w) => w.command)).toEqual([
			'podman secret create db_password -',
			'podman secret create api_token ./api_token.txt',
			'podman secret create mode_octal -',
			'podman secret create mode_plain -',
		]);
		expect(secretWarnings.every((w) => w.impact === 'degraded')).toBe(true);
		expect(secretWarnings[0]!.message).toContain('marked external');
		expect(secretWarnings[1]!.message).toContain('top-level secrets file: ./api_token.txt');

		expect(
			res.systemdCommands.some((cmd) =>
				cmd.includes('podman secret create api_token ./api_token.txt'),
			),
		).toBe(true);
		expect(
			res.systemdCommands.findIndex((cmd) => cmd.includes('podman secret create db_password -')),
		).toBeLessThan(
			res.systemdCommands.findIndex((cmd) => cmd.includes('systemctl --user daemon-reload')),
		);

		const readme = formatDependencySkipReport('secure', res.warnings) ?? '';
		expect(readme).toContain('Podman secrets to create on the target host');
		expect(readme).toContain('- podman secret create db_password -');
		expect(readme).toContain('- podman secret create api_token ./api_token.txt');
		expect(readme).not.toContain('Other degraded items');
	});

	it('emits Secret= directives for the quadlet-secrets sample template', () => {
		const tpl = SAMPLE_TEMPLATES['quadlet-secrets'];
		const res = convertToQuadlet(tpl.content, {
			...DEFAULT_OPTIONS,
			stackName: tpl.stackName,
			extractSecretsToEnvFile: true,
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;
		const db = res.files.find((f) => f.filename === 'db.container')!;
		expect(db.content).toContain(
			'Secret=db_password,type=mount,target=db_password,mode=0400',
		);
		const warning = res.warnings.find((w) => w.code === 'secrets-provisioning');
		expect(warning?.command).toBe('podman secret create db_password ./db_password.txt');
	});
});

describe('convertToQuadlet docker run CLI conversion', () => {
	it('parses multiline docker run with continuations, quoted args, capabilities, devices, and command', () => {
		const cmd = `sudo docker run -dit \\
  --name media-transcoder \\
  --hostname transcoder.local \\
  --user 1000:1000 \\
  -w /opt/transcoder \\
  --entrypoint /usr/bin/tini \\
  -p 127.0.0.1:9000:9000 \\
  -v "/srv/media files:/media:ro" \\
  -e "TRANSCODE_ARGS=--preset fast" \\
  -e API_SECRET_KEY=transcode-secret \\
  --env-file /etc/transcoder/common.env \\
  --cap-add SYS_ADMIN \\
  --device /dev/dri:/dev/dri \\
  -l "org.example.role=worker node" \\
  --restart unless-stopped \\
  jellyfin/jellyfin:latest --ffmpeg /usr/lib/jellyfin-ffmpeg/ffmpeg`;

		const res = convertToQuadlet(cmd, {
			...DEFAULT_OPTIONS,
			stackName: 'media',
			selinuxMode: 'private-Z',
			extractSecretsToEnvFile: true,
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		expect(res.inputMode).toBe('docker-run');
		expect(res.serviceCount).toBe(1);

		const unit = res.files.find((f) => f.filename === 'media-transcoder.container')!;
		expect(unit).toBeDefined();
		expect(unit.content).toContain('Image=docker.io/jellyfin/jellyfin:latest');
		expect(unit.content).toContain('ContainerName=media-transcoder');
		expect(unit.content).toContain('HostName=transcoder.local');
		expect(unit.content).toContain('User=1000:1000');
		expect(unit.content).toContain('WorkingDir=/opt/transcoder');
		expect(unit.content).toContain('Entrypoint=/usr/bin/tini');
		expect(unit.content).toContain('Exec=--ffmpeg /usr/lib/jellyfin-ffmpeg/ffmpeg');
		expect(unit.content).toContain('PublishPort=127.0.0.1:9000:9000');
		expect(unit.content).toContain('Volume=/srv/media files:/media:ro,Z');
		expect(unit.content).toContain('EnvironmentFile=/etc/transcoder/common.env');
		expect(unit.content).toContain('EnvironmentFile=%h/.config/containers/systemd/media.env');
		expect(unit.content).toContain('Environment="TRANSCODE_ARGS=--preset fast"');
		expect(unit.content).toContain('AddCapability=SYS_ADMIN');
		expect(unit.content).toContain('AddDevice=/dev/dri:/dev/dri');
		expect(unit.content).toContain('Label="org.example.role=worker node"');
		expect(unit.content).toContain('Restart=always');
		expect(
			res.systemdCommands.some((c) =>
				c.includes('systemctl --user daemon-reload && systemctl --user start media-transcoder.service'),
			),
		).toBe(true);
	});

	it('maps the Jellyfin template device, userns, and group-add flags', () => {
		const tpl = SAMPLE_TEMPLATES['docker-run-jellyfin'];
		const res = convertToQuadlet(tpl.content, {
			...DEFAULT_OPTIONS,
			stackName: tpl.stackName,
			selinuxMode: 'private-Z',
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;
		const unit = res.files.find((f) => f.filename === 'jellyfin.container')!;
		expect(unit.content).toContain('AddDevice=/dev/dri:/dev/dri');
		expect(unit.content).toContain('GroupAdd=keep-groups');
		expect(unit.content).toContain('UserNS=keep-id');
		expect(unit.content).toContain('User=1000:1000');
		expect(unit.content).toContain('Volume=/srv/media:/media:ro,Z');
		expect(unit.content).toContain('WantedBy=default.target');
	});

	it('publishes Pi-hole DNS on 53 and moves the web UI to 8080', () => {
		const tpl = SAMPLE_TEMPLATES['pihole-rootless'];
		const res = convertToQuadlet(tpl.content, {
			...DEFAULT_OPTIONS,
			stackName: tpl.stackName,
			selinuxMode: 'private-Z',
			extractSecretsToEnvFile: true,
			enableAutoUpdate: true,
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;
		const unit = res.files.find((f) => f.filename === 'pihole.container')!;
		expect(unit.content).toContain('PublishPort=53:53/tcp');
		expect(unit.content).toContain('PublishPort=53:53/udp');
		expect(unit.content).toContain('PublishPort=8080:80/tcp');
		expect(unit.content).toContain('Environment=FTLCONF_dns_listeningMode=ALL');
		expect(unit.content).toContain('Volume=/srv/pihole/etc-pihole:/etc/pihole:Z');
		expect(unit.content).toContain('AutoUpdate=registry');
		expect(unit.content).not.toContain('AddCapability=NET_ADMIN');
		expect(unit.content).not.toContain('sample-pihole-web-password');
		const env = res.files.find((f) => f.filename === 'pihole.env')!;
		expect(env.content).toContain('FTLCONF_webserver_api_password=sample-pihole-web-password');
	});

	it('writes WantedBy=default.target for rootless boot units and multi-user.target for rootful', () => {
		const tpl = SAMPLE_TEMPLATES['rootless-boot-nginx'];
		const rootless = convertToQuadlet(tpl.content, {
			...DEFAULT_OPTIONS,
			stackName: tpl.stackName,
			installScope: 'rootless',
			generateSharedNetwork: false,
		});
		expect(rootless.ok).toBe(true);
		if (!rootless.ok) return;
		expect(rootless.files).toHaveLength(1);
		expect(rootless.files[0]!.content).toContain('WantedBy=default.target');
		expect(rootless.files[0]!.installPath).toContain('.config/containers/systemd');

		const rootful = convertToQuadlet(tpl.content, {
			...DEFAULT_OPTIONS,
			stackName: tpl.stackName,
			installScope: 'rootful',
			generateSharedNetwork: false,
		});
		expect(rootful.ok).toBe(true);
		if (!rootful.ok) return;
		expect(rootful.files[0]!.content).toContain('WantedBy=multi-user.target');
		expect(rootful.files[0]!.installPath).toContain('/etc/containers/systemd');
	});

	it('supports podman run with inline equals syntax (--publish=..., --network=...)', () => {
		const cmd =
			'podman run --rm --name=dns --network=dnsnet --publish=5353:53/udp coredns/coredns:1.11.3 -conf /Corefile';
		const res = convertToQuadlet(cmd, { ...DEFAULT_OPTIONS, stackName: 'dnsstack' });
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		expect(res.inputMode).toBe('docker-run');
		const dnsUnit = res.files.find((f) => f.filename === 'dns.container')!;
		expect(dnsUnit.content).toContain('Image=docker.io/coredns/coredns:1.11.3');
		expect(dnsUnit.content).toContain('PublishPort=5353:53/udp');
		expect(dnsUnit.content).toContain('Exec=-conf /Corefile');
		expect(dnsUnit.content).toContain('Network=dnsstack.network');
	});

	it('respects -- option terminator before image and preserves spaces in command arguments', () => {
		const cmd = 'docker run -d -- alpine:3.20 sh -c "echo ready && sleep 60"';
		const res = convertToQuadlet(cmd, { ...DEFAULT_OPTIONS, stackName: 'probe' });
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const probeUnit = res.files[0]!;
		expect(probeUnit.content).toContain('Image=docker.io/library/alpine:3.20');
		expect(probeUnit.content).toContain('Exec=sh -c "echo ready && sleep 60"');
	});
});

describe('convertToQuadlet boundary error handling', () => {
	it('returns structured error on empty input', () => {
		const res = convertToQuadlet('   \n  ', DEFAULT_OPTIONS);
		expect(res.ok).toBe(false);
		if (!res.ok) {
			expect(res.error.length).toBeGreaterThan(0);
		}
	});

	it('returns structured error on malformed YAML syntax', () => {
		const res = convertToQuadlet('services: [unclosed', DEFAULT_OPTIONS);
		expect(res.ok).toBe(false);
		if (!res.ok) {
			expect(res.error).toContain('Failed to parse Compose YAML');
			expect(res.error).not.toMatch(/[\u2013\u2014]/);
		}
	});

	it('returns structured error when Compose YAML lacks a services mapping', () => {
		const res = convertToQuadlet('version: "3.9"\nvolumes:\n  data:\n', DEFAULT_OPTIONS);
		expect(res.ok).toBe(false);
		if (!res.ok) {
			expect(res.error).toContain('services');
		}
	});

	it('returns structured error on unterminated quotes or missing image in docker run', () => {
		const badQuote = convertToQuadlet('docker run -e "UNCLOSED=1 nginx:alpine', DEFAULT_OPTIONS);
		expect(badQuote.ok).toBe(false);

		const missingImg = convertToQuadlet('docker run -d -p 8080:80', DEFAULT_OPTIONS);
		expect(missingImg.ok).toBe(false);
	});
});

describe('SAMPLE_TEMPLATES and buildZipArchive', () => {
	it('converts every sample template and applies private-Z only when a volume is present', () => {
		const expectedIds: SampleTemplateId[] = [
			'web-postgres-redis',
			'immich-stack',
			'vaultwarden-caddy',
			'nextcloud-mariadb',
			'docker-run-jellyfin',
			'healthcheck-depends',
			'rootless-boot-nginx',
			'pihole-rootless',
			'quadlet-vs-compose',
			'quadlet-secrets',
			'debug-quadlet',
			'traefik-proxy',
			'rootless-permissions',
			'systemd-hardening',
			'migration-guide',
			'volumes-syntax-demo',
		];

		expect(Object.keys(SAMPLE_TEMPLATES).sort()).toEqual([...expectedIds].sort());

		for (const id of expectedIds) {
			const tpl = SAMPLE_TEMPLATES[id];
			expect(tpl).toBeDefined();
			expect(tpl.content).not.toMatch(/[\u2013\u2014]/);
			expect(tpl.label).not.toMatch(/[\u2013\u2014]/);
			expect(tpl.content).not.toContain('{{');

			const res = convertToQuadlet(tpl.content, {
				stackName: tpl.stackName,
				installScope: 'rootless',
				selinuxMode: 'private-Z',
				enableAutoUpdate: true,
				generateSharedNetwork: true,
				extractSecretsToEnvFile: true,
			});

			expect(res.ok).toBe(true);
			if (!res.ok) continue;
			expect(res.inputMode).toBe(tpl.mode);
			expect(res.files[0]!.unitType).toBe('container');
			expect(res.files[0]!.content).toContain('[Container]');
			expect(res.files[0]!.content).toContain('WantedBy=default.target');
			const containerWithVolume = res.files.find(
				(file) => file.unitType === 'container' && file.content.includes('Volume='),
			);
			if (containerWithVolume) {
				expect(containerWithVolume.content).toContain(':Z');
			}
		}
	});

	it('maps the immich-stack sample to /data with Valkey 8 and VectorChord 16', () => {
		const tpl = SAMPLE_TEMPLATES['immich-stack'];
		const res = convertToQuadlet(tpl.content, {
			stackName: tpl.stackName,
			installScope: 'rootless',
			selinuxMode: 'none',
			enableAutoUpdate: true,
			generateSharedNetwork: true,
			extractSecretsToEnvFile: true,
		});

		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const serverUnit = res.files.find((file) => file.filename === 'immich-server.container');
		const redisUnit = res.files.find((file) => file.filename === 'redis.container');
		const dbUnit = res.files.find((file) => file.filename === 'database.container');

		expect(serverUnit?.content).toContain('Volume=/srv/immich/library:/data');
		expect(serverUnit?.content).not.toContain('/usr/src/app/upload');
		expect(redisUnit?.content).toContain('Image=docker.io/valkey/valkey:8-bookworm');
		expect(dbUnit?.content).toContain('Image=ghcr.io/immich-app/postgres:16-vectorchord0.3.0');
	});

	it('maps the volumes syntax sample to Volume= lines and one .volume unit', () => {
		const tpl = SAMPLE_TEMPLATES['volumes-syntax-demo'];
		const res = convertToQuadlet(tpl.content, {
			stackName: tpl.stackName,
			installScope: 'rootless',
			selinuxMode: 'none',
			enableAutoUpdate: false,
			generateSharedNetwork: true,
			extractSecretsToEnvFile: true,
		});
		expect(res.ok).toBe(true);
		if (!res.ok) return;
		const db = res.files.find((file) => file.filename === 'db.container');
		expect(db?.content).toContain('Volume=pgdata.volume:/var/lib/postgresql/data');
		expect(db?.content).toContain('Volume=/srv/compose-demo/config:/etc/postgres/conf.d:ro');
		expect(db?.content).toContain('Volume=/srv/compose-demo/private:/var/lib/private:Z');
		expect(db?.content).toContain('Volume=/srv/compose-demo/init:/docker-entrypoint-initdb.d:ro');
		expect(db?.content).not.toContain('init:/docker-entrypoint-initdb.d:ro,z');
		const vol = res.files.find((file) => file.filename === 'pgdata.volume');
		expect(vol?.content).toContain('VolumeName=pgdata');
		expect(res.files.some((file) => file.filename === 'external-archive.volume')).toBe(false);
		const web = res.files.find((file) => file.filename === 'web.container');
		expect(web?.content).toContain('Volume=external-archive:/usr/share/nginx/archive:ro');
		expect(res.warnings).toEqual([]);
	});

	it('computes standard IEEE 802.3 CRC32 checksums accurately', () => {
		const bytes = new TextEncoder().encode('123456789');
		expect(computeCrc32(bytes)).toBe(0xcbf43926);
	});

	it('marks bundled env files as owner-only in the ZIP regardless of filename', () => {
		const yaml = `
services:
  app:
    image: nginx
    env_file: [prod.env.local, .env]
`;
		const res = convertToQuadlet(yaml, DEFAULT_OPTIONS, () => 'TOKEN=sample\n');
		expect(res.ok).toBe(true);
		if (!res.ok) return;

		const zip = buildZipArchive(buildExportEntries(res.files, 'demo', res.warnings));
		const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
		const end = zip.length - 22;
		const modes = new Map<string, number>();
		let offset = view.getUint32(end + 16, true);
		while (offset < end) {
			expect(view.getUint32(offset, true)).toBe(0x02014b50);
			const length = view.getUint16(offset + 28, true);
			const name = new TextDecoder().decode(zip.subarray(offset + 46, offset + 46 + length));
			modes.set(name, (view.getUint32(offset + 38, true) >>> 16) & 0o777);
			offset += 46 + length + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
		}
		expect(modes.get('prod.env.local')).toBe(0o600);
		expect(modes.get('env')).toBe(0o600);
		expect(modes.get('app.container')).toBe(0o644);
	});

	it('builds a valid uncompressed PKZIP archive with local headers, central directory, CRC32, and EOCD', () => {
		const inputFiles = [
			{
				filename: 'webapp.container',
				content: '[Container]\nImage=docker.io/library/nginx:alpine\n',
			},
			{
				filename: 'webapp.network',
				content: '[Network]\nNetworkName=webapp\n',
			},
			{
				filename: 'webapp.env',
				content: 'API_SECRET=hunter2\n',
			},
		];

		const startMs = performance.now();
		const zip = buildZipArchive(inputFiles);
		const elapsedMs = performance.now() - startMs;

		expect(elapsedMs).toBeLessThan(50);
		expect(zip.byteLength).toBeGreaterThan(100);

		const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
		expect(view.getUint32(0, true)).toBe(0x04034b50);

		const firstContentBytes = new TextEncoder().encode(inputFiles[0]!.content);
		expect(view.getUint16(8, true)).toBe(0);
		expect(view.getUint32(14, true)).toBe(computeCrc32(firstContentBytes));
		expect(view.getUint32(18, true)).toBe(firstContentBytes.byteLength);
		expect(view.getUint32(22, true)).toBe(firstContentBytes.byteLength);

		const eocdOffset = zip.byteLength - 22;
		expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
		expect(view.getUint16(eocdOffset + 8, true)).toBe(3);
		expect(view.getUint16(eocdOffset + 10, true)).toBe(3);

		const centralDirOffset = view.getUint32(eocdOffset + 16, true);
		expect(view.getUint32(centralDirOffset, true)).toBe(0x02014b50);

		const decodedText = new TextDecoder().decode(zip);
		for (const file of inputFiles) {
			expect(decodedText).toContain(file.filename);
			expect(decodedText).toContain(file.content);
		}
	});
});
