import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { resolve } from 'node:path';

const repoRoot = resolve(import.meta.dir, '../../../../../../');

const deploy = {
	id: 'deploy-new',
	organization_id: 'org',
	project_id: 'project',
	release: 'c'.repeat(40),
	environment: 'production',
	first_seen_at: new Date('2026-10-03T12:00:00Z'),
};
const pending = {
	id: 'group',
	pending_resolution_type: 'commit' as const,
	pending_resolution_commit_sha: 'a'.repeat(40),
	pending_resolution_requested_at: new Date('2026-10-02T12:00:00Z'),
};
let groups: Parameters<
	typeof import('../evaluate-pending-resolution-for-deploy').evaluatePendingResolutionForDeploy
>[3] = [pending];
let github: { installationId: number; repoFullName: string } | null;
let githubContextError: Error | null;
let clientSetupError: Error | null;
let investigations: {
	id: string;
	organization_id: string;
	project_id: string;
	fix_pr_number: number | null;
	error_group_id: string;
	fix_deployed_recorded?: boolean;
}[];
let previousDeploy: typeof deploy | null;
let comparison:
	| { status: string; commits: { sha: string; message: string }[] }
	| { error: { message: string } };
const compareCommits = mock(async () => comparison);
const resolveFromDeploy = mock(async (..._args: unknown[]) => ({ status: 'resolved' }));
const getGithubWriteContext = mock(async () => {
	if (githubContextError) throw githubContextError;
	return github;
});
const forInstallation = mock(() => {
	if (clientSetupError) throw clientSetupError;
	return { compareCommits };
});

mock.module('~core/logger', () => ({
	logger: { info() {}, warning() {}, debug() {}, error() {} },
}));
const fakeDb = {
	selectFrom(table: string) {
		const filters: [string, string, unknown][] = [];
		const query = {
			select() {
				return query;
			},
			where(column: string | unknown, operator?: string, value?: unknown) {
				if (typeof column === 'string') filters.push([column, operator!, value]);
				return query;
			},
			orderBy() {
				return query;
			},
			limit() {
				return query;
			},
			async execute() {
				if (table !== 'investigations') return groups;
				return investigations.filter(
					(row) => row.fix_pr_number !== null && !row.fix_deployed_recorded,
				);
			},
			async executeTakeFirst() {
				if (filters.some(([column, operator]) => column === 'first_seen_at' && operator === '<')) {
					return previousDeploy;
				}
				return deploy;
			},
		};
		return query;
	},
};
mock.module(resolve(repoRoot, 'packages/~db/client.ts'), () => ({
	db: fakeDb,
	pool: {},
}));
mock.module(resolve(repoRoot, 'packages/~db/services/error-groups-service/index.ts'), () => ({
	ErrorGroups: { resolveFromDeploy },
}));
mock.module(
	resolve(repoRoot, 'packages/~db/services/project-integrations-service/index.ts'),
	() => ({
		ProjectIntegrations: { getGithubWriteContext },
	}),
);
mock.module(resolve(repoRoot, 'packages/~integrations/server/github/github.ts'), () => ({
	Github: { forInstallation },
}));
mock.module(resolve(repoRoot, 'packages/~integrations/server/opencode/opencode-client.ts'), () => ({
	OpenCodeClient: { cleanupResolvedWorkspaces: mock(async () => {}) },
}));

const { evaluateContainmentForDeploy } = await import('../evaluate-fix-containment');

describe('pending commit deployment resolution', () => {
	beforeEach(() => {
		deploy.release = 'c'.repeat(40);
		groups = [{ ...pending }];
		github = { installationId: 1, repoFullName: 'owner/repo' };
		githubContextError = null;
		clientSetupError = null;
		investigations = [];
		previousDeploy = null;
		comparison = { status: 'ahead', commits: [{ sha: deploy.release, message: 'later change' }] };
		compareCommits.mockClear();
		resolveFromDeploy.mockClear();
		getGithubWriteContext.mockClear();
		forInstallation.mockClear();
	});

	test('a deployed marker resolves a proposed fix without any merge webhook', async () => {
		groups = [];
		investigations = [
			{
				id: 'inv',
				organization_id: 'org',
				project_id: 'project',
				fix_pr_number: 42,
				error_group_id: 'inv-group',
			},
		];
		previousDeploy = { ...deploy, id: 'previous', release: 'b'.repeat(40) };
		comparison = {
			status: 'ahead',
			commits: [{ sha: 'new-sha', message: 'Fix checkout [Rasputin-Fix: inv]' }],
		};
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(compareCommits).toHaveBeenCalledWith(
			'owner/repo',
			previousDeploy.release,
			deploy.release,
		);
		expect(resolveFromDeploy).toHaveBeenCalledWith(
			'inv-group',
			deploy.id,
			'marker',
			'test',
			deploy.first_seen_at,
			'inv',
		);
	});

	test('leaves a proposed fix pending when its marker is not in the deployment', async () => {
		groups = [];
		investigations = [
			{
				id: 'inv',
				organization_id: 'org',
				project_id: 'project',
				fix_pr_number: 42,
				error_group_id: 'inv-group',
			},
		];
		previousDeploy = { ...deploy, id: 'previous', release: 'b'.repeat(40) };
		comparison = {
			status: 'ahead',
			commits: [{ sha: 'new-sha', message: 'Rasputin-Fix: another-inv' }],
		};
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(resolveFromDeploy).not.toHaveBeenCalled();
	});

	test('does not check an already deployed fix again', async () => {
		groups = [];
		investigations = [
			{
				id: 'inv',
				organization_id: 'org',
				project_id: 'project',
				fix_pr_number: 42,
				error_group_id: 'inv-group',
				fix_deployed_recorded: true,
			},
		];
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(compareCommits).not.toHaveBeenCalled();
		expect(resolveFromDeploy).not.toHaveBeenCalled();
	});

	test('keeps next-deployment requests independent of a marker comparison failure', async () => {
		groups = [
			{ ...pending, pending_resolution_type: 'next_deploy', pending_resolution_commit_sha: null },
		];
		investigations = [
			{
				id: 'inv',
				organization_id: 'org',
				project_id: 'project',
				fix_pr_number: 42,
				error_group_id: 'inv-group',
			},
		];
		previousDeploy = { ...deploy, id: 'previous', release: 'b'.repeat(40) };
		comparison = { error: { message: 'GitHub failure' } };
		await expect(evaluateContainmentForDeploy(deploy.id, 'test')).rejects.toThrow('GitHub failure');
		expect(resolveFromDeploy).toHaveBeenCalledTimes(1);
	});

	test.each([
		'context',
		'client',
		'compare',
	] as const)('finishes all next-deployment requests before a GitHub %s failure', async (failure) => {
		groups = [
			{ ...pending },
			{
				...pending,
				id: 'next-group',
				pending_resolution_type: 'next_deploy',
				pending_resolution_commit_sha: null,
			},
			{
				...pending,
				id: 'another-next-group',
				pending_resolution_type: 'next_deploy',
				pending_resolution_commit_sha: null,
			},
		];
		if (failure === 'context') githubContextError = new Error('GitHub failure');
		if (failure === 'client') clientSetupError = new Error('GitHub failure');
		if (failure === 'compare') comparison = { error: { message: 'GitHub failure' } };

		await expect(evaluateContainmentForDeploy(deploy.id, 'test')).rejects.toThrow('GitHub failure');
		expect(resolveFromDeploy).toHaveBeenCalledTimes(2);
		for (const id of ['next-group', 'another-next-group']) {
			expect(resolveFromDeploy).toHaveBeenCalledWith(
				id,
				deploy.id,
				'ancestry',
				'test',
				deploy.first_seen_at,
			);
		}
	});

	test('resolves next-deployment requests without contacting GitHub', async () => {
		groups = [
			{ ...pending, pending_resolution_type: 'next_deploy', pending_resolution_commit_sha: null },
		];
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(resolveFromDeploy).toHaveBeenCalledTimes(1);
		expect(getGithubWriteContext).not.toHaveBeenCalled();
		expect(forInstallation).not.toHaveBeenCalled();
		expect(compareCommits).not.toHaveBeenCalled();
	});

	test('processes each request once when mixed request types succeed', async () => {
		groups = [
			{ ...pending },
			{
				...pending,
				id: 'next-group',
				pending_resolution_type: 'next_deploy',
				pending_resolution_commit_sha: null,
			},
		];
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(resolveFromDeploy.mock.calls.map((args) => args[0])).toEqual(['next-group', pending.id]);
		expect(compareCommits).toHaveBeenCalledTimes(1);
	});

	test('checks target ancestry on the first deployment, even when the target is not in the commit list', async () => {
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(compareCommits).toHaveBeenCalledWith(
			'owner/repo',
			pending.pending_resolution_commit_sha,
			deploy.release,
		);
		expect(resolveFromDeploy).toHaveBeenCalledTimes(1);
	});

	for (const status of ['behind', 'diverged']) {
		test(`does not resolve when the deployed release is ${status} relative to the target`, async () => {
			comparison = { status, commits: [{ sha: deploy.release, message: 'unrelated change' }] };
			await evaluateContainmentForDeploy(deploy.id, 'test');
			expect(resolveFromDeploy).not.toHaveBeenCalled();
		});
	}

	test('resolves abbreviated SHAs only after GitHub confirms their identity or ancestry', async () => {
		groups = [{ ...pending, pending_resolution_commit_sha: ' AAAAAAA ' }];
		comparison = { status: 'identical', commits: [] };
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(compareCommits).toHaveBeenCalledWith('owner/repo', 'aaaaaaa', deploy.release);
		expect(resolveFromDeploy).toHaveBeenCalledTimes(1);
	});

	test('keeps requests pending when GitHub cannot verify the SHA', async () => {
		comparison = { error: { message: 'SHA not found' } };
		await expect(evaluateContainmentForDeploy(deploy.id, 'test')).rejects.toThrow('SHA not found');
		expect(resolveFromDeploy).not.toHaveBeenCalled();
	});

	test('does not guess that an abbreviated SHA matches when GitHub is unavailable', async () => {
		github = null;
		groups = [{ ...pending, pending_resolution_commit_sha: deploy.release.slice(0, 7) }];
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(resolveFromDeploy).not.toHaveBeenCalled();
	});

	test('can resolve an exact SHA without GitHub', async () => {
		github = null;
		groups = [{ ...pending, pending_resolution_commit_sha: deploy.release }];
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(resolveFromDeploy).toHaveBeenCalledTimes(1);
		expect(compareCommits).not.toHaveBeenCalled();
	});

	test('does not treat two matching abbreviations as verified without GitHub', async () => {
		github = null;
		deploy.release = 'aaaaaaa';
		groups = [{ ...pending, pending_resolution_commit_sha: 'aaaaaaa' }];
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(resolveFromDeploy).not.toHaveBeenCalled();
	});

	test('shares one ancestry check across groups targeting the same commit', async () => {
		groups = [{ ...pending }, { ...pending, id: 'second-group' }];
		await evaluateContainmentForDeploy(deploy.id, 'test');
		expect(compareCommits).toHaveBeenCalledTimes(1);
		expect(resolveFromDeploy).toHaveBeenCalledTimes(2);
	});
});
