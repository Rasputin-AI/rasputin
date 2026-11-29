import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { CodeSnippetKey, CodeSnippetRow } from './code-snippets-service-types';

export const findCodeSnippetByKey = async (
	key: CodeSnippetKey,
	now = new Date(),
): Promise<CodeSnippetRow | null> => {
	const row = await db
		.selectFrom(TABLES.CodeSnippet)
		.selectAll()
		.where('project_id', '=', key.projectId)
		.where('release', '=', key.release)
		.where('path', '=', key.path)
		.where('target_line', '=', key.targetLine)
		.where('expires_at', '>', now)
		.executeTakeFirst();

	return row ?? null;
};
