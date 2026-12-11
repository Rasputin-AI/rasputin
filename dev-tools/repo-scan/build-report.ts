import {
	type RepoScanReport,
	repoScanReportSchema,
} from '../../packages/~db/schemas/repo-scan-schema';
import { type Analyzer, countFunctions, listSourceFiles } from './analyze-sources';
import { assessApp } from './assess-app';
import type { AppFacts, Facts } from './facts-schema';

type ReportApp = RepoScanReport['apps'][number];

const buildApp = (repoDir: string, app: AppFacts, analyzer: Analyzer): ReportApp => {
	const files = listSourceFiles(repoDir, app.sourceRoots);
	const hasTypeScript = files.some((file) => /\.[cm]?tsx?$/.test(file));

	const { verdict, findings, setup } = assessApp(app, { hasTypeScript });
	const { caveats: _, ...described } = app;
	const reportApp: ReportApp = { ...described, verdict, findings, setup, functions: null };

	// Counts are only shown for apps Rasputin supports, where they mean something.
	if (verdict !== 'supported') {
		return reportApp;
	}

	if (files.length === 0) {
		throw new Error(`${app.path} is supported but its sourceRoots contain no source files.`);
	}

	const { counts, failedFiles } = countFunctions(analyzer, files);
	reportApp.functions = counts;

	if (failedFiles > 0) {
		reportApp.findings.push({
			severity: 'caveat',
			message: `${failedFiles} source files could not be analyzed.`,
		});
	}

	return reportApp;
};

export const buildReport = (repoDir: string, facts: Facts, analyzer: Analyzer): RepoScanReport =>
	repoScanReportSchema.parse({
		version: 1,
		monorepo: facts.monorepo,
		packageManager: facts.packageManager,
		apps: facts.apps.map((app) => buildApp(repoDir, app, analyzer)),
	});
