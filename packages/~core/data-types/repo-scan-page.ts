import type { RepoScanReport } from '~db/schemas/repo-scan-schema';

export type RepoScanPage = {
	slug: string;
	name: string;
	logo_url: string | null;
	repository: string;
	commit_sha: string;
	sdk_version: string;
	scanned_at: Date;
	published_at: Date | null;
	report: RepoScanReport;
};
