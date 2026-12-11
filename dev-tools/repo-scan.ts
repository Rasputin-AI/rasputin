/**
 * Scans a public GitHub repository for the outreach report pages. It reads files only: nothing from
 * the scanned repository is installed, built or run.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type RepoScanReport, repoScanSlugSchema } from '~db/schemas/repo-scan-schema';
import { RepoScans } from '~db/services';
import env from '~env';
import { loadAnalyzer } from './repo-scan/analyze-sources';
import { buildReport } from './repo-scan/build-report';
import { findFactProblems } from './repo-scan/check-facts';
import { cloneRepo, parseGithubUrl, type Repo } from './repo-scan/clone-repo';
import { collectFacts } from './repo-scan/collect/collect-facts';
import { type Facts, factsSchema } from './repo-scan/facts-schema';
import { githubIdentity } from './repo-scan/github-identity';

type Checkout = ReturnType<typeof cloneRepo>;

// Printed before every write, because the environment decides which database that is.
const DATABASE_HOST = new URL(env.database.POOLED_URL as string).host;

const USAGE = `Usage: bun run repo:scan <https://github.com/owner/repo> [--fresh | --report | --save | --publish]

  (no flag)  clone and write facts.json for completion; never overwrites an existing one
  --fresh    discard the clone and facts.json, then collect again
  --report   check facts.json and print the report without saving it
  --save     same as --report, then save it unpublished
  --publish  publish the saved scan of this repository`;

const FLAGS = ['--fresh', '--report', '--save', '--publish'];

const fail: (message: string) => never = (message) => {
	console.error(message);
	process.exit(1);
};

const parseArguments = (argv: string[]) => {
	const flags = argv.filter((argument) => argument.startsWith('--'));
	const [url, ...extra] = argv.filter((argument) => !argument.startsWith('--'));
	const repo = parseGithubUrl(url ?? '');
	const [flag] = flags;

	const hasUnknownFlag = flags.some((candidate) => !FLAGS.includes(candidate));

	if (!repo || extra.length > 0 || flags.length > 1 || hasUnknownFlag) {
		return fail(USAGE);
	}

	return { repo, flag };
};

const publish = async (repo: Repo): Promise<void> => {
	console.info(`Database: ${DATABASE_HOST}`);

	const slugs = await RepoScans.publish(repo.fullName);

	if (slugs.length === 0) {
		fail(`No saved scan for ${repo.fullName}. Run --save first.`);
	}

	console.info(`Published: ${slugs.map((slug) => `/scan/${slug}`).join(', ')}`);
};

const collect = async (repo: Repo, checkout: Checkout, factsPath: string): Promise<void> => {
	if (existsSync(factsPath)) {
		console.info(`Kept the existing facts file: ${factsPath}\nUse --fresh to collect again.`);
		return;
	}

	const identity = await githubIdentity(repo);

	const facts = {
		repository: repo.fullName,
		commit_sha: checkout.commitSha,
		...identity,
		...collectFacts(checkout.repoDir),
	};

	writeFileSync(factsPath, `${JSON.stringify(facts, null, '\t')}\n`);

	const apps = facts.apps.map((app) => app.path).join(', ') || 'none';

	console.info(`Repository: ${checkout.repoDir}`);
	console.info(`Commit: ${checkout.commitSha}`);
	console.info(`Facts: ${factsPath}`);
	console.info(`Candidate apps: ${apps}`);
	console.info(
		'\nNext: complete the facts file (see .claude/skills/repo-scan), then run --report.',
	);
};

const readFacts = (repo: Repo, checkout: Checkout, factsPath: string): Facts => {
	if (!existsSync(factsPath)) {
		fail('No facts file yet. Run without a flag first.');
	}

	const parsed = factsSchema.safeParse(JSON.parse(readFileSync(factsPath, 'utf8')));

	if (!parsed.success) {
		fail(`Invalid ${factsPath}:\n${parsed.error.message}`);
	}

	const facts = parsed.data;

	if (facts.repository !== repo.fullName || facts.commit_sha !== checkout.commitSha) {
		fail('The facts file describes a different repository or commit. Run --fresh.');
	}

	const problems = findFactProblems(checkout.repoDir, facts);

	if (problems.length > 0) {
		fail(`Facts that do not check out:\n  ${problems.join('\n  ')}`);
	}

	return facts;
};

const printApp = (app: RepoScanReport['apps'][number]): void => {
	console.info(`\n${app.path}  [${app.verdict}]`);

	for (const finding of app.findings) {
		console.info(`  ${finding.severity}: ${finding.message}`);
	}

	if (app.setup) {
		console.info(`  setup: ${app.setup.integration}, ${app.setup.method}`);
	}

	if (!app.functions) {
		return;
	}

	const { instrumentable, total, skippedByReason } = app.functions;
	console.info(`  functions: ${instrumentable} of ${total} instrumentable`);

	for (const [reason, count] of Object.entries(skippedByReason)) {
		console.info(`    ${reason}: ${count}`);
	}
};

const createReport = async (repo: Repo, checkout: Checkout, factsPath: string) => {
	const facts = readFacts(repo, checkout, factsPath);
	const analyzer = await loadAnalyzer();
	const report = buildReport(checkout.repoDir, facts, analyzer);
	const reportPath = join(checkout.resultsDir, 'report.json');

	writeFileSync(reportPath, `${JSON.stringify(report, null, '\t')}\n`);

	for (const app of report.apps) {
		printApp(app);
	}

	console.info(`\nReport: ${reportPath}`);

	return { facts, report, sdkVersion: analyzer.SDK_VERSION };
};

const save = async (repo: Repo, checkout: Checkout, factsPath: string): Promise<void> => {
	const { facts, report, sdkVersion } = await createReport(repo, checkout, factsPath);
	const slug = repoScanSlugSchema.safeParse(facts.slug);

	if (!slug.success) {
		fail('Set "slug" in the facts file to the website domain, such as trigger.dev.');
	}

	console.info(`Database: ${DATABASE_HOST}`);

	const result = await RepoScans.save({
		slug: slug.data,
		name: facts.name,
		repository: repo.fullName,
		commitSha: checkout.commitSha,
		sdkVersion,
		report,
	});

	if (!result.saved) {
		fail(`Slug ${slug.data} already belongs to ${result.slugTakenBy}.`);
	}

	console.info(`Saved /scan/${slug.data} unpublished. Review it, then run --publish.`);
};

const run = async (): Promise<void> => {
	const { repo, flag } = parseArguments(process.argv.slice(2));

	// Publishing only touches the saved record, so it needs no clone.
	if (flag === '--publish') {
		await publish(repo);
		return;
	}

	const checkout = cloneRepo(repo, { fresh: flag === '--fresh' });
	const factsPath = join(checkout.resultsDir, 'facts.json');

	if (flag === '--report') {
		await createReport(repo, checkout, factsPath);
		return;
	}

	if (flag === '--save') {
		await save(repo, checkout, factsPath);
		return;
	}

	await collect(repo, checkout, factsPath);
};

await run();
process.exit(0);
