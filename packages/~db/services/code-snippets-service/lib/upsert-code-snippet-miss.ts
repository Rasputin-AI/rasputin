import { CODE_SNIPPET_MISS_TTL_MS, TABLES } from '~core/constants';
import { db } from '../../..';
import type { CodeSnippetRow, UpsertMissInput } from './code-snippets-service-types';

export const upsertCodeSnippetMiss = async (input: UpsertMissInput): Promise<CodeSnippetRow> => {
	const now = input.now ?? new Date();
	const expiresAt = new Date(now.getTime() + CODE_SNIPPET_MISS_TTL_MS);

	return db
		.insertInto(TABLES.CodeSnippet)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId,
			release: input.release,
			path: input.path,
			target_line: input.targetLine,
			start_line: input.targetLine,
			end_line: input.targetLine,
			content: null,
			fetched_at: now,
			expires_at: expiresAt,
		})
		.onConflict((oc) =>
			oc.columns(['project_id', 'release', 'path', 'target_line']).doUpdateSet({
				organization_id: input.organizationId,
				start_line: input.targetLine,
				end_line: input.targetLine,
				content: null,
				fetched_at: now,
				expires_at: expiresAt,
			}),
		)
		.returningAll()
		.executeTakeFirstOrThrow();
};
