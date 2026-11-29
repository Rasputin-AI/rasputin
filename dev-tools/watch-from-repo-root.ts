import { join } from 'node:path';

const repoRoot = join(import.meta.dir, '..');
const entry = process.argv[2];
if (!entry) {
	throw new Error('Pass the app entry path from the repo root, e.g. apps/api/src/app.ts');
}

const subprocess = Bun.spawn([process.execPath, '--no-orphans', '--watch', entry], {
	cwd: repoRoot,
	stdout: 'inherit',
	stderr: 'inherit',
	stdin: 'inherit',
	env: process.env,
});

process.exit(await subprocess.exited);
