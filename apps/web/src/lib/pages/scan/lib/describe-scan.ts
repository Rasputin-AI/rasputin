import type { RepoScanPage } from '~core/data-types';

export type ScanApp = RepoScanPage['report']['apps'][number];

export type Technology = { name: string; logoSrc: string | undefined };

const TECHNOLOGIES: Record<string, { name: string; logoSrc?: string }> = {
	node: { name: 'Node.js', logoSrc: '/logos/node-logo.svg' },
	bun: { name: 'Bun', logoSrc: '/logos/bun-logo.svg' },
	deno: { name: 'Deno' },
	next: { name: 'Next.js' },
	hono: { name: 'Hono', logoSrc: '/logos/hono-logo.svg' },
	express: { name: 'Express', logoSrc: '/logos/express-js-logo.svg' },
	fastify: { name: 'Fastify', logoSrc: '/logos/fastify-logo.svg' },
	elysia: { name: 'Elysia', logoSrc: '/logos/elysia.svg' },
	sveltekit: { name: 'SvelteKit', logoSrc: '/logos/svelte-logo.png' },
	nestjs: { name: 'NestJS' },
	remix: { name: 'Remix' },
	koa: { name: 'Koa', logoSrc: '/logos/koa-logo.svg' },
};

export const formatCount = (count: number): string => count.toLocaleString('en-US');

export const formatScanDate = (date: Date | string): string =>
	new Date(date).toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC',
	});

const toTechnology = (id: string): Technology | undefined => {
	const known = TECHNOLOGIES[id];

	if (!known) {
		return undefined;
	}

	return { name: known.name, logoSrc: known.logoSrc };
};

/** The frameworks first, then the runtime. Anything unrecognised is left out. */
export const technologies = (app: ScanApp): Technology[] => {
	const ids = app.frameworks.map((framework) => framework.value.name);

	if (app.runtime) {
		ids.push(app.runtime.value.name);
	}

	return ids.map(toTechnology).filter((technology) => technology !== undefined);
};

export const technologyName = (id: string): string => TECHNOLOGIES[id]?.name ?? id;

export const isSupported = (app: ScanApp): boolean => app.verdict === 'supported';

/** Rounded down, so it never reads 100% while something is skipped. */
export const coveragePercent = (app: ScanApp): number | undefined => {
	if (!app.functions || app.functions.total === 0) {
		return undefined;
	}

	return Math.floor((app.functions.instrumentable / app.functions.total) * 100);
};

const functionCount = (app: ScanApp): number => app.functions?.total ?? 0;

/** Supported apps first, largest of them at the top. */
export const sortedApps = (scan: RepoScanPage): ScanApp[] =>
	[...scan.report.apps].sort(
		(left, right) =>
			Number(isSupported(right)) - Number(isSupported(left)) ||
			functionCount(right) - functionCount(left),
	);

export const describeRecordable = ({
	instrumentable,
	total,
}: NonNullable<ScanApp['functions']>): string => {
	if (instrumentable === total) {
		return 'all of them';
	}

	return `${formatCount(instrumentable)} of them`;
};

export const coverageSummary = (app: ScanApp): string => {
	const percent = coveragePercent(app);

	if (percent === undefined) {
		return "Rasputin can't record this app yet.";
	}

	return `${percent}% of functions can be recorded.`;
};

/** Blockers say why an app is not supported. Without one, the open questions are all there is. */
export const reasonsFor = (app: ScanApp): string[] => {
	const blockers = app.findings.filter((finding) => finding.severity === 'blocker');

	if (blockers.length > 0) {
		return blockers.map((finding) => finding.message);
	}

	return app.findings.map((finding) => finding.message);
};

export type AppFunctions = { path: string; instrumentable: number; total: number };

/** Only supported apps are counted. The one Rasputin can record the most of comes first. */
export const functionsByApp = (scan: RepoScanPage): AppFunctions[] =>
	scan.report.apps
		.filter((app) => app.functions !== null)
		.map((app) => ({
			path: app.path,
			instrumentable: app.functions?.instrumentable ?? 0,
			total: app.functions?.total ?? 0,
		}))
		.sort((left, right) => right.instrumentable - left.instrumentable);

export const sumFunctions = (apps: AppFunctions[]) => {
	const totals = { instrumentable: 0, total: 0 };

	for (const app of apps) {
		totals.instrumentable += app.instrumentable;
		totals.total += app.total;
	}

	return totals;
};

/** Rounded down, like the coverage rings. */
export const percentOf = (part: number, whole: number): number => {
	if (whole === 0) {
		return 0;
	}

	return Math.floor((part / whole) * 100);
};
