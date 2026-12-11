import { posix } from 'node:path';
import type { AppFacts } from '../facts-schema';
import { isDirectory } from '../repo-files';
import { DOCKERFILE, detectRuntime } from './detect-runtime';
import type { Workspace } from './read-workspace';
import type { PackageJson, RepoReader } from './repo-reader';

const FRAMEWORKS: Record<string, string> = {
	express: 'express',
	fastify: 'fastify',
	hono: 'hono',
	elysia: 'elysia',
	next: 'next',
	koa: 'koa',
	'@nestjs/core': 'nestjs',
	'@remix-run/express': 'remix',
	'@remix-run/node': 'remix',
	'@remix-run/serve': 'remix',
	'@sveltejs/kit': 'sveltekit',
	svelte: 'svelte',
};

const OBSERVABILITY: Array<[RegExp, string]> = [
	[/^@sentry\//, 'sentry'],
	[/^@opentelemetry\/(sdk-node|sdk-trace-node|auto-instrumentations-node)$/, 'opentelemetry'],
	[/^dd-trace$/, 'datadog'],
	[/^newrelic$/, 'newrelic'],
];

const SERVERLESS_CONFIG =
	/^(serverless\.(yml|yaml|ts)|wrangler\.(toml|jsonc?)|vercel\.json|netlify\.toml)$/;

const TSC_ONLY_BUILD = /^tsc(\s+(-b|(-p|--project)\s+\S+))?$/;

const filesIn = (reader: RepoReader, directory: string): string[] =>
	reader.files.filter((file) => posix.dirname(file) === directory);

const detectFrameworks = (
	reader: RepoReader,
	workspace: Workspace,
	directory: string,
	manifest: PackageJson,
): AppFacts['frameworks'] => {
	const packageFile = posix.join(directory, 'package.json');
	const dependencies = manifest.dependencies ?? {};

	// SvelteKit and Svelte are normally dev dependencies.
	const svelteDevDependencies = Object.entries(manifest.devDependencies ?? {}).filter(
		([name]) => name === 'svelte' || name === '@sveltejs/kit',
	);

	const candidates = { ...Object.fromEntries(svelteDevDependencies), ...dependencies };
	const frameworks = new Map<string, AppFacts['frameworks'][number]>();

	for (const [dependency, spec] of Object.entries(candidates)) {
		const name = FRAMEWORKS[dependency];

		if (!name) {
			continue;
		}

		let section = 'devDependencies';
		if (dependency in dependencies) {
			section = 'dependencies';
		}

		frameworks.set(name, {
			value: { name, version: workspace.declaredVersion(dependency, spec) },
			source: 'detected',
			evidence: [reader.keyEvidence(packageFile, dependency, section)],
		});
	}

	return [...frameworks.values()];
};

const detectObservability = (
	reader: RepoReader,
	directory: string,
	manifest: PackageJson,
): AppFacts['observability'] => {
	const packageFile = posix.join(directory, 'package.json');
	const tools = new Map<string, AppFacts['observability'][number]>();

	for (const dependency of Object.keys(manifest.dependencies ?? {})) {
		const name = OBSERVABILITY.find(([pattern]) => pattern.test(dependency))?.[1];

		if (!name) {
			continue;
		}

		tools.set(name, {
			value: name,
			source: 'detected',
			evidence: [reader.keyEvidence(packageFile, dependency, 'dependencies')],
		});
	}

	return [...tools.values()];
};

/** Only builds whose output shape is certain. The rest are left for review. */
const detectBuild = (
	reader: RepoReader,
	directory: string,
	manifest: PackageJson,
	frameworks: AppFacts['frameworks'],
): AppFacts['build'] => {
	const bundling = frameworks.filter((fact) => ['next', 'sveltekit'].includes(fact.value.name));

	if (bundling.length > 0) {
		let tool = 'vite';

		if (bundling.some((fact) => fact.value.name === 'next')) {
			tool = 'next';
		}

		return {
			value: { tool, output: 'bundled' },
			source: 'detected',
			evidence: bundling.flatMap((fact) => fact.evidence),
		};
	}

	if (!TSC_ONLY_BUILD.test(manifest.scripts?.build ?? '')) {
		return null;
	}

	const packageFile = posix.join(directory, 'package.json');

	return {
		value: { tool: 'tsc', output: 'unbundled' },
		source: 'detected',
		evidence: [reader.keyEvidence(packageFile, 'build', 'scripts')],
	};
};

const detectStartCommand = (
	reader: RepoReader,
	directory: string,
	manifest: PackageJson,
): AppFacts['startCommand'] => {
	const command = manifest.scripts?.start;

	if (!command) {
		return null;
	}

	const packageFile = posix.join(directory, 'package.json');

	return {
		value: command,
		source: 'detected',
		evidence: [reader.keyEvidence(packageFile, 'start', 'scripts')],
	};
};

/** A serverless config proves serverless. Its absence proves nothing. */
const detectDeployment = (reader: RepoReader, directory: string): AppFacts['deployment'] => {
	const config = filesIn(reader, directory).find((file) =>
		SERVERLESS_CONFIG.test(posix.basename(file)),
	);

	if (!config) {
		return null;
	}

	return { value: 'serverless', source: 'detected', evidence: [{ file: config }] };
};

export const detectApp = (
	reader: RepoReader,
	workspace: Workspace,
	directory: string,
	manifest: PackageJson,
): AppFacts => {
	const frameworks = detectFrameworks(reader, workspace, directory, manifest);

	const sourceRoots = ['src', 'app']
		.map((folder) => posix.join(directory, folder))
		.filter((folder) => isDirectory(`${reader.repoDir}/${folder}`));

	return {
		name: manifest.name ?? directory,
		path: directory,
		agentNotes: [],
		runtime: detectRuntime(reader, directory, manifest),
		frameworks,
		startCommand: detectStartCommand(reader, directory, manifest),
		build: detectBuild(reader, directory, manifest, frameworks),
		deployment: detectDeployment(reader, directory),
		observability: detectObservability(reader, directory, manifest),
		sourceRoots,
	};
};

/** Libraries are left out: an app has a server framework, a start script or deployment config. */
export const looksLikeApp = (
	reader: RepoReader,
	workspace: Workspace,
	directory: string,
	manifest: PackageJson,
): boolean => {
	const hasServerDependency = Object.keys(manifest.dependencies ?? {}).some(
		(name) => name in FRAMEWORKS && name !== 'svelte',
	);

	const servesRequests = hasServerDependency || '@sveltejs/kit' in (manifest.devDependencies ?? {});

	// A monorepo's root start script usually only orchestrates the apps below it.
	if (directory === '.' && workspace.monorepo) {
		return servesRequests;
	}

	const hasDeploymentFile = filesIn(reader, directory).some((file) => {
		const name = posix.basename(file);
		return DOCKERFILE.test(name) || SERVERLESS_CONFIG.test(name);
	});

	return servesRequests || manifest.scripts?.start !== undefined || hasDeploymentFile;
};
