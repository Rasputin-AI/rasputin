import { beforeEach, expect, mock, test } from 'bun:test';
import { resolve } from 'node:path';
import env from '~env';

const repoRoot = resolve(import.meta.dir, '../../../../../');
let validSignature = true;
const deleteByInstallationId = mock(async (..._args: unknown[]) => true);
mock.module('~core/logger', () => ({
	logger: { createContext: () => 'test', info() {}, warning() {}, debug() {}, error() {} },
}));
mock.module(
	resolve(repoRoot, 'packages/~db/services/github-installations-service/index.ts'),
	() => ({ GithubInstallations: { deleteByInstallationId } }),
);
mock.module('~env', () => ({
	default: {
		...env,
		github: { ...env.github, GITHUB_WEBHOOK_SECRET: 'test-secret' },
	},
}));
mock.module(resolve(repoRoot, 'packages/~integrations/server/github/github.ts'), () => ({
	Github: { verifyWebhookSignature: () => validSignature },
}));

const { postGithubWebhookHandler } = await import('./post-github-webhook.handler');
const send = (event: string, payload: unknown) =>
	postGithubWebhookHandler.handle(
		new Request('http://localhost/webhook', {
			method: 'POST',
			headers: {
				'content-type': 'application/json',
				'X-GitHub-Event': event,
				'X-Hub-Signature-256': 'test-signature',
			},
			body: JSON.stringify(payload),
		}),
	);

beforeEach(() => {
	validSignature = true;
	deleteByInstallationId.mockClear();
});

test('acknowledges PR merge events without tracking investigations', async () => {
	const response = await send('pull_request', {
		action: 'closed',
		pull_request: { merged: true, number: 42, merge_commit_sha: 'sha' },
	});
	expect(response.status).toBe(200);
	expect(await response.json()).toEqual({ ok: true });
	expect(deleteByInstallationId).not.toHaveBeenCalled();
});

test('still cleans up a deleted GitHub installation', async () => {
	const response = await send('installation', { action: 'deleted', installation: { id: 123 } });
	expect(response.status).toBe(200);
	expect(deleteByInstallationId).toHaveBeenCalledWith(123, 'test');
});

test('still rejects webhook requests with an invalid signature', async () => {
	validSignature = false;
	const response = await send('installation', { action: 'deleted', installation: { id: 123 } });
	expect(response.status).toBe(401);
	expect(deleteByInstallationId).not.toHaveBeenCalled();
});
