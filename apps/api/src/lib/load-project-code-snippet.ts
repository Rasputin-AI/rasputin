import type { CodeSnippetResult } from '~core/data-types';
import { normalizeRepoFilePath, sliceFileSnippet } from '~core/lib';
import { logger } from '~core/logger';
import { CodeSnippets, ProjectIntegrations } from '~db/services';
import type { CodeSnippetRow } from '~db/services/code-snippets-service/lib/code-snippets-service-types';
import type { GithubWriteContext } from '~db/services/project-integrations-service/lib/github-write-context';
import { Github } from '~integrations/server';

type LoadProjectCodeSnippetInput = {
	projectId: string;
	organizationId: string;
	release: string;
	path: string;
	targetLine: number;
	contextId: string;
	github?: GithubWriteContext;
};

const snippetResult = (row: CodeSnippetRow): CodeSnippetResult => ({
	snippet:
		row.content === null
			? null
			: {
					path: row.path,
					release: row.release,
					target_line: row.target_line,
					start_line: row.start_line,
					end_line: row.end_line,
					lines: row.content.split('\n'),
				},
	reason: row.content === null ? 'cached_miss' : null,
});

// Callers authorize the project and resolve a repository-relative path first.
export const loadProjectCodeSnippet = async (
	input: LoadProjectCodeSnippetInput,
): Promise<CodeSnippetResult> => {
	const path = normalizeRepoFilePath(input.path);
	if (
		!path ||
		path.split('/').includes('..') ||
		!Number.isInteger(input.targetLine) ||
		input.targetLine < 1
	) {
		return { snippet: null, reason: 'source_location_missing' };
	}

	const key = {
		projectId: input.projectId,
		release: input.release,
		path,
		targetLine: input.targetLine,
	};

	const cached = await CodeSnippets.findByKey(key);
	if (cached) return snippetResult(cached);

	const github =
		input.github ??
		(await ProjectIntegrations.getGithubWriteContext(
			input.projectId,
			input.organizationId,
			input.contextId,
		));

	if (!github) return { snippet: null, reason: 'github_not_configured' };

	const fetched = await Github.forInstallation(github.installationId).getFileAtRef(
		github.repoFullName,
		path,
		input.release,
	);

	if ('error' in fetched) {
		if (fetched.error.code === 'not_found') {
			await CodeSnippets.upsertMiss({ ...key, organizationId: input.organizationId });
			return { snippet: null, reason: 'file_not_found' };
		}

		logger.warning('Transient GitHub error fetching code snippet', input.contextId, {
			projectId: input.projectId,
			path,
			release: input.release,
			message: fetched.error.message,
		});
		return { snippet: null, reason: 'github_transient_error' };
	}

	if (input.targetLine > fetched.content.split('\n').length) {
		return { snippet: null, reason: 'line_not_found' };
	}

	const sliced = sliceFileSnippet(fetched.content, input.targetLine);

	const stored = await CodeSnippets.upsertHit({
		...key,
		organizationId: input.organizationId,
		startLine: sliced.start_line,
		endLine: sliced.end_line,
		content: sliced.content,
	});

	return snippetResult(stored);
};
