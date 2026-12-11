import { TABLES } from '~core/constants';
import { db } from '../../..';

export const publishRepoScan = async (repository: string): Promise<string[]> => {
	const now = new Date();
	const rows = await db
		.updateTable(TABLES.RepoScan)
		.set({ published_at: now, updated_at: now })
		.where('repository', '=', repository)
		.returning('slug')
		.execute();

	return rows.map((row) => row.slug);
};
