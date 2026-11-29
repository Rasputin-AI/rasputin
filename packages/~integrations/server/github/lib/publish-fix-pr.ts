import type { Octokit } from '@octokit/rest';
import { buildFixTree } from './build-fix-tree';
import type {
	GithubFixPrErrorCode,
	PublishGithubFixPrInput,
	PublishGithubFixPrResult,
} from './fix-pr-types';
import type { GithubConnection } from './github-connection';
import { githubStatus } from './github-request-error';
import { parseRepoFullName } from './parse-repo-full-name';

const failure = (code: GithubFixPrErrorCode, message: string): PublishGithubFixPrResult => ({
	error: { code, message },
});

const loadBranch = async (octokit: Octokit, owner: string, repo: string, branchName: string) => {
	try {
		const { data: ref } = await octokit.rest.git.getRef({
			owner,
			repo,
			ref: `heads/${branchName}`,
		});

		const { data: commit } = await octokit.rest.git.getCommit({
			owner,
			repo,
			commit_sha: ref.object.sha,
		});

		return { sha: ref.object.sha, tree: commit.tree.sha };
	} catch (error) {
		if (githubStatus(error) === 404) return null;
		throw error;
	}
};

const findPr = async (octokit: Octokit, owner: string, repo: string, branchName: string) => {
	const { data } = await octokit.rest.pulls.list({
		owner,
		repo,
		head: `${owner}:${branchName}`,
		state: 'all',
	});

	return data[0] ?? null;
};

export async function publishFixPr(
	this: GithubConnection,
	input: PublishGithubFixPrInput,
): Promise<PublishGithubFixPrResult> {
	const { octokit } = this;
	const { owner, repo } = parseRepoFullName(input.repoFullName);

	try {
		let pull = input.prNumber
			? (await octokit.rest.pulls.get({ owner, repo, pull_number: input.prNumber })).data
			: await findPr(octokit, owner, repo, input.branchName);

		if (pull?.state === 'closed') {
			return failure('pr_closed', 'The pull request has been closed or merged.');
		}

		if (
			pull &&
			(pull.head.ref !== input.branchName ||
				pull.head.repo?.full_name.toLowerCase() !== input.repoFullName.toLowerCase())
		) {
			return failure('branch_changed', 'The pull request no longer uses the investigation branch.');
		}

		const desired = await buildFixTree(octokit, owner, repo, input);
		if ('error' in desired) return failure('invalid_patch', desired.error);

		const branch = await loadBranch(octokit, owner, repo, input.branchName);
		if (pull && !branch) return failure('branch_changed', 'The pull request branch was deleted.');

		if (branch && branch.tree !== desired.sha) {
			if (!input.previousFix) {
				return failure('branch_changed', 'The existing branch does not match this fix.');
			}

			const previous = await buildFixTree(octokit, owner, repo, input.previousFix);
			if ('error' in previous || branch.tree !== previous.sha) {
				return failure(
					'branch_changed',
					'The pull request contains changes made outside Rasputin.',
				);
			}
		}

		if (!branch || branch.tree !== desired.sha) {
			const { data: commit } = await octokit.rest.git.createCommit({
				owner,
				repo,
				message: input.commitMessage,
				tree: desired.sha,
				parents: [branch?.sha ?? input.baseSha],
				author: { name: 'Rasputin', email: 'rasputin@users.noreply.github.com' },
				committer: { name: 'Rasputin', email: 'rasputin@users.noreply.github.com' },
			});

			try {
				if (branch) {
					// A concurrent push makes this fail rather than overwriting someone else's work.
					await octokit.rest.git.updateRef({
						owner,
						repo,
						ref: `heads/${input.branchName}`,
						sha: commit.sha,
						force: false,
					});
				} else {
					await octokit.rest.git.createRef({
						owner,
						repo,
						ref: `refs/heads/${input.branchName}`,
						sha: commit.sha,
					});
				}
			} catch (error) {
				if (githubStatus(error) !== 422 && githubStatus(error) !== 409) throw error;
				// A retry may follow GitHub accepting a revision before Postgres records it.

				const current = await loadBranch(octokit, owner, repo, input.branchName);
				if (current?.tree !== desired.sha) {
					return failure(
						'branch_changed',
						'The branch changed while publishing. Please try again.',
					);
				}
			}
		}

		if (pull) {
			if (pull.title !== input.prTitle || pull.body !== input.prBody) {
				await octokit.rest.pulls.update({
					owner,
					repo,
					pull_number: pull.number,
					title: input.prTitle,
					body: input.prBody,
				});
			}

			return {
				status: input.prNumber ? 'updated' : 'existing',
				prNumber: pull.number,
				prUrl: pull.html_url,
			};
		}

		const { data: repository } = await octokit.rest.repos.get({ owner, repo });
		try {
			const { data } = await octokit.rest.pulls.create({
				owner,
				repo,
				title: input.prTitle,
				body: input.prBody,
				head: input.branchName,
				base: repository.default_branch,
			});

			return { status: 'created', prNumber: data.number, prUrl: data.html_url };
		} catch (error) {
			pull = await findPr(octokit, owner, repo, input.branchName);
			if (pull?.state === 'open') {
				return { status: 'existing', prNumber: pull.number, prUrl: pull.html_url };
			}

			throw error;
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		const status = githubStatus(error);

		return failure(
			status === 403 ? 'permission_denied' : status === 404 ? 'repo_not_found' : 'github_error',
			message,
		);
	}
}
