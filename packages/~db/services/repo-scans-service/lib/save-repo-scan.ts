import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { RepoScanReport } from '../../../schemas/repo-scan-schema';

/** Rescanning replaces the record and unpublishes it, so an unreviewed report is never public. */
export const saveRepoScan = async (input: {
	slug: string;
	name: string;
	repository: string;
	commitSha: string;
	sdkVersion: string;
	report: RepoScanReport;
}): Promise<{ saved: true } | { saved: false; slugTakenBy: string }> => {
	const existing = await db
		.selectFrom(TABLES.RepoScan)
		.select('repository')
		.where('slug', '=', input.slug)
		.executeTakeFirst();

	if (existing && existing.repository !== input.repository) {
		return { saved: false, slugTakenBy: existing.repository };
	}

	const now = new Date();
	const values = {
		name: input.name,
		repository: input.repository,
		commit_sha: input.commitSha,
		sdk_version: input.sdkVersion,
		report: JSON.stringify(input.report),
		scanned_at: now,
		published_at: null,
		updated_at: now,
	};

	await db
		.insertInto(TABLES.RepoScan)
		.values({ ...values, slug: input.slug })
		.onConflict((conflict) => conflict.column('slug').doUpdateSet(values))
		.execute();

	return { saved: true };
};
