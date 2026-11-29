import { expect, test } from 'bun:test';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildCompletionPlugin } from '../lib/build-completion-plugin';
import { createCompletionOutbox } from '../workspace/completion-outbox';
import rasputinCompletionPlugin from '../workspace/rasputin-plugin';

test('completion survives a lost acknowledgment and restart, without clearing newer pending turns', async () => {
	const directory = await mkdtemp(join(tmpdir(), 'rasputin-completion-'));
	try {
		let accepted = false;
		const first = await createCompletionOutbox(directory, async () => accepted);
		const turn = {
			sessionId: 'session',
			promptId: 'prompt',
			startedAt: 1,
			state: 'pending' as const,
		};
		await first.save(turn);
		await first.flush();
		expect(await readdir(directory)).toEqual(['prompt.json']);

		const restarted = await createCompletionOutbox(directory, async () => accepted);
		await restarted.save({ ...turn, promptId: 'newer', state: 'running' });
		accepted = true;
		await Promise.all([restarted.flush(), restarted.flush()]);
		expect(restarted.list()).toEqual([{ ...turn, promptId: 'newer', state: 'running' }]);
		expect(await readdir(directory)).toEqual(['newer.json']);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
});

test('OpenCode hook records launch, rejects duplicate execution and retries completion after restart', async () => {
	const directory = await mkdtemp(join(tmpdir(), 'rasputin-plugin-'));
	const originalFetch = globalThis.fetch;
	const originalEnv = { ...process.env };
	let callbackAccepted = false;
	let attempts = 0;
	let newerTurnBusy = false;
	let aborts = 0;
	const promptId = 'msg_000000000000_rasputin_00000000000040008000000000000000';
	let hooks: Awaited<ReturnType<typeof rasputinCompletionPlugin>> | undefined;
	const waitUntil = async (predicate: () => Promise<boolean>) => {
		const deadline = Date.now() + 2_000;
		while (!(await predicate())) {
			if (Date.now() > deadline) throw new Error('Completion did not finish');
			await Bun.sleep(10);
		}
	};

	Object.assign(process.env, {
		RASPUTIN_COMPLETION_DIRECTORY: directory,
		RASPUTIN_COMPLETION_URL: 'https://api.test/completion',
		RASPUTIN_COMPLETION_TOKEN: 'scoped-token',
		RASPUTIN_WORKSPACE_URL: 'https://workspace.test',
		RASPUTIN_MACHINE_ID: 'machine',
		OPENCODE_SERVER_PASSWORD: 'password',
	});
	globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
		const url = new URL(String(input));
		if (url.hostname === 'api.test') {
			attempts++;
			expect(init?.headers).toMatchObject({ Authorization: 'Bearer scoped-token' });
			expect(JSON.parse(String(init?.body))).toMatchObject({ machineId: 'machine', promptId });
			return callbackAccepted
				? Response.json({ status: 'success', payload: { accepted: true } })
				: new Response(null, { status: 503 });
		}
		if (url.pathname === '/global/health') return Response.json({ healthy: true });
		if (url.pathname === '/session/status')
			return Response.json(newerTurnBusy ? { session: { type: 'busy' } } : {});
		if (url.pathname.endsWith('/abort')) {
			aborts++;
			return Response.json(true);
		}
		return Response.json([
			{ info: { id: promptId, role: 'user', time: { created: Date.now() } }, parts: [] },
			{
				info: {
					id: 'answer',
					role: 'assistant',
					time: { created: Date.now(), completed: Date.now() },
				},
				parts: [],
			},
			...(newerTurnBusy
				? [{ info: { id: 'newer-prompt', role: 'user', time: { created: Date.now() } }, parts: [] }]
				: []),
		]);
	}) as typeof fetch;

	try {
		hooks = await rasputinCompletionPlugin();
		const input = { sessionID: 'session' };
		const output = { message: { id: promptId, time: { created: Date.now() } } };
		await hooks['chat.message'](input, output);
		expect(await readdir(join(directory, 'turns'))).toEqual([`${promptId}.json`]);
		await expect(hooks['chat.message'](input, output)).rejects.toThrow('already been accepted');
		await hooks.event({ event: { type: 'session.idle', properties: { sessionID: 'session' } } });
		await waitUntil(async () => attempts > 0);
		await hooks.dispose();

		// Simulate a restart that missed the old idle event, after a newer turn has already started.
		const outbox = await createCompletionOutbox(join(directory, 'turns'), async () => false);
		await outbox.save({
			sessionId: 'session',
			promptId,
			startedAt: Date.now() - 16 * 60_000,
			state: 'running',
		});
		newerTurnBusy = true;
		callbackAccepted = true;
		hooks = await rasputinCompletionPlugin();
		await hooks.event({ event: { type: 'session.idle', properties: { sessionID: 'session' } } });
		await waitUntil(async () => (await readdir(join(directory, 'turns'))).length === 0);
		expect(attempts).toBeGreaterThan(1);
		expect(aborts).toBe(0);
	} finally {
		await hooks?.dispose();
		globalThis.fetch = originalFetch;
		for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key];
		Object.assign(process.env, originalEnv);
		await rm(directory, { recursive: true, force: true });
	}
});

test('the installed plugin bundle exposes only its OpenCode entry point', async () => {
	const directory = await mkdtemp(join(tmpdir(), 'rasputin-bundle-'));
	try {
		const path = join(directory, 'completion-plugin.js');
		await writeFile(path, await buildCompletionPlugin());
		const plugin = await import(pathToFileURL(path).href);
		expect(Object.keys(plugin)).toEqual(['default']);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
});
