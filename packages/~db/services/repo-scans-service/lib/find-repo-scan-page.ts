import { TABLES } from '~core/constants';
import type { RepoScanPage } from '~core/data-types/repo-scan-page';
import { db } from '../../..';
import { repoScanReportSchema } from '../../../schemas/repo-scan-schema';

export const findRepoScanPage = async (slug: string): Promise<RepoScanPage | undefined> => {
	const row = await db
		.selectFrom(TABLES.RepoScan)
		.select([
			'slug',
			'name',
			'logo_url',
			'repository',
			'commit_sha',
			'sdk_version',
			'scanned_at',
			'published_at',
			'report',
		])
		.where('slug', '=', slug)
		.executeTakeFirst();

	if (!row) return undefined;

	return { ...row, report: repoScanReportSchema.parse(row.report) };
};
