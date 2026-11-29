import { expect, mock, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { parseUnifiedDiff } from '~core/lib/parse-unified-diff';

let repository = '';
mock.module('../../boxd/boxd', () => ({
	Boxd: {
		execMachine: async (
			_machineId: string,
			request: { command: string[]; env: Record<string, string> },
		) => {
			const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'sh';
			const result = Bun.spawnSync([shell, ...request.command.slice(1)], {
				cwd: repository,
				env: { ...process.env, ...request.env },
			});

			return {
				success: result.exitCode === 0,
				exitCode: result.exitCode,
				stdout: result.stdout.toString(),
				stderr: result.stderr.toString(),
			};
		},
	},
}));
const { readInvestigationPatch } = await import('../lib/read-investigation-patch');

test('patch snapshots include retained changes and new files without altering the real index', async () => {
	repository = mkdtempSync(join(tmpdir(), 'rasputin-patch-'));
	if (!resolve(repository).startsWith(`${resolve(tmpdir())}${sep}rasputin-patch-`)) {
		throw new Error('Unexpected temporary repository path');
	}
	const git = (...args: string[]) => {
		const result = Bun.spawnSync(['git', ...args], { cwd: repository });
		expect(result.exitCode).toBe(0);
		return result.stdout.toString().trim();
	};

	try {
		git('init', '-q');
		writeFileSync(join(repository, 'source.ts'), 'before\n');
		writeFileSync(join(repository, 'deleted.ts'), 'deleted\n');
		git('add', '.');
		git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'baseline');
		const baseSha = git('rev-parse', 'HEAD');
		writeFileSync(join(repository, 'source.ts'), 'intermediate\n');
		git('add', '.');
		writeFileSync(join(repository, 'source.ts'), 'after\n');
		writeFileSync(join(repository, 'new file.ts'), 'new\n');
		rmSync(join(repository, 'deleted.ts'));
		mkdirSync(join(repository, '.rasputin'));
		writeFileSync(join(repository, '.rasputin', 'result.json'), '{"internal":true}\n');
		const index = readFileSync(join(repository, '.git', 'index'));

		const patch = await readInvestigationPatch('machine', baseSha);
		const files = parseUnifiedDiff(patch);
		expect(files.map((file) => file.path).sort()).toEqual([
			'deleted.ts',
			'new file.ts',
			'source.ts',
		]);
		expect(patch).toContain('+after');
		expect(patch).not.toContain('intermediate');
		expect(patch).not.toContain('.rasputin');
		expect(readFileSync(join(repository, '.git', 'index'))).toEqual(index);

		writeFileSync(join(repository, 'source.ts'), 'before\n');
		writeFileSync(join(repository, 'deleted.ts'), 'deleted\n');
		rmSync(join(repository, 'new file.ts'));
		expect(await readInvestigationPatch('machine', baseSha)).toBe('');
	} finally {
		rmSync(repository, { recursive: true, force: true });
	}
});

test('diff parsing retains binary, renamed and empty files alongside text changes', () => {
	const files = parseUnifiedDiff(
		[
			'diff --git a/image.png b/image.png',
			'GIT binary patch',
			'literal 0',
			'HcmV?d00001',
			'diff --git a/old.ts b/new.ts',
			'similarity index 100%',
			'rename from old.ts',
			'rename to new.ts',
			'diff --git "a/empty\\tfile.ts" "b/empty\\tfile.ts"',
			'new file mode 100644',
			'diff --git "a/\\303\\251.ts" "b/\\303\\251.ts"',
			'--- "a/\\303\\251.ts"',
			'+++ "b/\\303\\251.ts"',
			'@@ -1 +1,2 @@',
			'-before',
			'+after',
			'+another line',
		].join('\n'),
	);
	expect(files.map((file) => file.path)).toEqual(['image.png', 'new.ts', 'empty\tfile.ts', 'é.ts']);
	expect(files[0]?.binary).toBe(true);
	expect(files[1]?.status).toBe('renamed');
	expect(files[2]?.status).toBe('added');
	expect(files[3]?.hunks[0]?.lines.filter((line) => line.kind === 'added')).toHaveLength(2);
	expect(files[3]?.hunks[0]?.lines.filter((line) => line.kind === 'deleted')).toHaveLength(1);
});
