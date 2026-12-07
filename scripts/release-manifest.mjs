import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const local = fileURLToPath(new URL('../../../40_shared/scripts/indie-release-manifest.mjs', import.meta.url));
const fallback = '/Users/dake/Projects/aiapp/40_shared/scripts/indie-release-manifest.mjs';
const result = spawnSync(process.execPath, [existsSync(local) ? local : fallback, ...process.argv.slice(2)], {
	stdio: 'inherit',
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
