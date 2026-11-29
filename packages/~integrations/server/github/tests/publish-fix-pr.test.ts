import { expect, mock, test } from 'bun:test';
import { createHash } from 'node:crypto';
import type { Octokit } from '@octokit/rest';
import { createPatch } from 'diff';
import type { PublishGithubFixPrInput } from '../lib/fix-pr-types';
import { publishFixPr } from '../lib/publish-fix-pr';

const publishGithubFixPr = (octokit: Octokit, input: PublishGithubFixPrInput) =>
	publishFixPr.call({ octokit }, input);

const hash = (value: unknown) => createHash('sha1').update(JSON.stringify(value)).digest('hex');
const original = { 'a.ts': 'original a\n', 'b.ts': 'original b\n' };
const patch = (files: Partial<typeof original>) =>
	Object.entries(files)
		.map(([path, content]) => createPatch(path, original[path as keyof typeof original], content))
		.join('');

const setup = () => {
	const blobs = new Map<string, string>();
	const trees = new Map<string, typeof original>([['base-tree', original]]);
	const commits = new Map([['base', { tree: { sha: 'base-tree' } }]]);
	let branchSha: string | null = null;
	let pull: {
		number: number;
		html_url: string;
		state: string;
		title: string;
		body: string;
		head: { ref: string; repo: { full_name: string } };
	} | null = null;
	const missing = () => {
		throw Object.assign(new Error('Not found'), { status: 404 });
	};
	const git = {
		getCommit: mock(async ({ commit_sha }: { commit_sha: string }) => ({
			data: commits.get(commit_sha) ?? missing(),
		})),
		getRef: mock(async () => ({ data: { object: { sha: branchSha ?? missing() } } })),
		createBlob: mock(async ({ content }: { content: string }) => {
			const sha = hash(content);
			blobs.set(sha, content);
			return { data: { sha } };
		}),
		createTree: mock(
			async ({
				base_tree,
				tree,
			}: {
				base_tree: string;
				tree: { path: string; sha: string | null }[];
			}) => {
				const files = { ...trees.get(base_tree) } as typeof original;
				for (const entry of tree) {
					const path = entry.path as keyof typeof original;
					if (entry.sha === null) delete files[path];
					else files[path] = blobs.get(entry.sha)!;
				}
				const sha = hash(files);
				trees.set(sha, files);
				return { data: { sha } };
			},
		),
		createCommit: mock(async ({ tree }: { tree: string; parents: string[] }) => {
			const sha = `commit-${commits.size}`;
			commits.set(sha, { tree: { sha: tree } });
			return { data: { sha } };
		}),
		createRef: mock(async ({ sha }: { sha: string }) => {
			branchSha = sha;
		}),
		updateRef: mock(async ({ sha }: { sha: string; force: boolean }) => {
			branchSha = sha;
		}),
	};
	const pulls = {
		list: mock(async () => ({ data: pull ? [pull] : [] })),
		get: mock(async () => ({ data: pull ?? missing() })),
		create: mock(async ({ title, body, head }: { title: string; body: string; head: string }) => {
			pull = {
				number: 42,
				html_url: 'https://github.com/org/repo/pull/42',
				state: 'open',
				title,
				body,
				head: { ref: head, repo: { full_name: 'org/repo' } },
			};
			return { data: pull };
		}),
		update: mock(async ({ title, body }: { title: string; body: string }) => {
			Object.assign(pull!, { title, body });
		}),
	};
	const octokit = {
		rest: {
			git,
			pulls,
			repos: {
				get: async () => ({ data: { default_branch: 'main' } }),
				getContent: async ({ path, ref }: { path: keyof typeof original; ref: string }) => {
					expect(ref).toBe('base');
					return {
						data: { type: 'file', content: Buffer.from(original[path]).toString('base64') },
					};
				},
			},
		},
	} as unknown as Octokit;
	const input: PublishGithubFixPrInput = {
		repoFullName: 'org/repo',
		branchName: 'rasputin/fix',
		baseSha: 'base',
		patch: patch({ 'a.ts': 'fixed a\n', 'b.ts': 'fixed b\n' }),
		previousFix: null,
		prNumber: null,
		commitMessage: 'fix',
		prTitle: 'Fix the bug',
		prBody: 'Cause and fix',
	};

	return {
		octokit,
		input,
		git,
		pulls,
		trees,
		get files() {
			return trees.get(commits.get(branchSha!)!.tree.sha);
		},
		get head() {
			return branchSha ?? missing();
		},
		editExternally: () => {
			commits.set('external', { tree: { sha: 'external-tree' } });
			branchSha = 'external';
		},
		close: () => {
			pull!.state = 'closed';
		},
	};
};

test('creation and retries publish one branch and one PR', async () => {
	const state = setup();
	expect(await publishGithubFixPr(state.octokit, state.input)).toMatchObject({
		status: 'created',
		prNumber: 42,
	});
	expect(await publishGithubFixPr(state.octokit, state.input)).toMatchObject({
		status: 'existing',
		prNumber: 42,
	});
	expect(state.git.createCommit).toHaveBeenCalledTimes(1);
	expect(state.pulls.create).toHaveBeenCalledTimes(1);
	expect(state.files).toEqual({ 'a.ts': 'fixed a\n', 'b.ts': 'fixed b\n' });
});

test('a revision replaces the cumulative fix and keeps commit history', async () => {
	const state = setup();
	await publishGithubFixPr(state.octokit, state.input);
	const previousHead = state.head;
	const next = {
		...state.input,
		prNumber: 42,
		previousFix: state.input,
		patch: patch({ 'a.ts': 'revised a\n' }),
		prTitle: 'Revised fix',
		prBody: 'Revised action',
	};

	expect(await publishGithubFixPr(state.octokit, next)).toMatchObject({
		status: 'updated',
		prNumber: 42,
	});
	expect(state.files).toEqual({ 'a.ts': 'revised a\n', 'b.ts': 'original b\n' });
	expect(state.git.createCommit.mock.calls.at(-1)?.[0].parents).toEqual([previousHead]);
	expect(state.git.updateRef.mock.calls.at(-1)?.[0].force).toBe(false);
	expect(state.pulls.update).toHaveBeenCalledTimes(1);

	await publishGithubFixPr(state.octokit, next);
	expect(state.git.createCommit).toHaveBeenCalledTimes(2);
	expect(state.pulls.create).toHaveBeenCalledTimes(1);
});

test('an empty revision reverts the previously published fix', async () => {
	const state = setup();
	await publishGithubFixPr(state.octokit, state.input);
	expect(
		await publishGithubFixPr(state.octokit, {
			...state.input,
			prNumber: 42,
			previousFix: state.input,
			patch: '',
		}),
	).toMatchObject({ status: 'updated' });
	expect(state.files).toEqual(original);
});

test('external branch changes and closed PRs cannot be overwritten', async () => {
	const state = setup();
	await publishGithubFixPr(state.octokit, state.input);
	const next = {
		...state.input,
		prNumber: 42,
		previousFix: state.input,
		patch: patch({ 'a.ts': 'revised a\n' }),
	};
	state.editExternally();
	expect(await publishGithubFixPr(state.octokit, next)).toMatchObject({
		error: { code: 'branch_changed' },
	});
	expect(state.git.updateRef).not.toHaveBeenCalled();
	expect(state.git.createCommit).toHaveBeenCalledTimes(1);

	state.close();
	expect(await publishGithubFixPr(state.octokit, next)).toMatchObject({
		error: { code: 'pr_closed' },
	});
	expect(state.git.updateRef).not.toHaveBeenCalled();
});

test('a concurrent push is reported instead of force-pushed over', async () => {
	const state = setup();
	await publishGithubFixPr(state.octokit, state.input);
	state.git.updateRef.mockImplementationOnce(async () => {
		state.editExternally();
		throw Object.assign(new Error('Not a fast forward'), { status: 422 });
	});

	expect(
		await publishGithubFixPr(state.octokit, {
			...state.input,
			prNumber: 42,
			previousFix: state.input,
			patch: patch({ 'a.ts': 'revised a\n' }),
		}),
	).toMatchObject({
		error: { code: 'branch_changed' },
	});
	expect(state.git.updateRef.mock.calls.at(-1)?.[0].force).toBe(false);
	expect(state.head).toBe('external');
});
