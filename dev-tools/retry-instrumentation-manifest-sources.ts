import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { configDotenv } from 'dotenv';
import { TABLES } from '~core/constants';
import { buildManifestPathIndex } from '~core/lib/runtime-replay/manifest-path-index';
import { logger } from '~core/logger';
import { db } from '~db/client';
import { manifestPathIndexSchema } from '~db/schemas/schema-primitives';
import { InstrumentationManifests, ProjectIntegrations } from '~db/services';
import { instrumentationManifestFromStored } from '~db/services/instrumentation-manifests-service/lib/instrumentation-manifest-from-stored';
import { Github } from '~integrations/server';

configDotenv({ path: '.env' });

const indexedPathCount = (paths: Record<string, Record<string, string>>): number =>
	Object.values(paths).reduce((count, files) => count + Object.keys(files).length, 0);

const printUsage = (): void => {
	console.error(
		'Usage: bun run retry:instrumentation-manifest <instrumentationManifestId> --test|--live',
	);
};

const argv = process.argv.slice(2);
const manifestId = argv.find((arg) => !arg.startsWith('--'))?.trim();
const testMode = argv.includes('--test');
const liveMode = argv.includes('--live');

if (!manifestId || testMode === liveMode) {
	printUsage();
	process.exit(1);
}

const row = await db
	.selectFrom(TABLES.InstrumentationManifest)
	.select([
		'id',
		'organization_id',
		'project_id',
		'release',
		'sources',
		'source_roots',
		'schema_version',
		'verification',
		'path_index',
	])
	.where('id', '=', manifestId)
	.executeTakeFirst();

if (!row) {
	console.error(`Instrumentation manifest not found: ${manifestId}`);
	process.exit(1);
}

const parsed = instrumentationManifestFromStored(row);
if (!parsed) {
	console.error(`Instrumentation manifest is invalid: ${manifestId}`);
	process.exit(1);
}

const contextId = logger.createContext();
const github = await ProjectIntegrations.getGithubWriteContext(
	row.project_id,
	row.organization_id,
	contextId,
);

if (!github) {
	console.error(`No GitHub write context for project ${row.project_id}`);
	process.exit(1);
}

const resolved = await Github.resolveManifestSources({
	manifest: parsed,
	repoFullName: github.repoFullName,
	release: row.release,
	client: Github.forInstallation(github.installationId),
});

const pathIndex = buildManifestPathIndex(resolved.manifest);
const beforePathIndex = manifestPathIndexSchema.safeParse(row.path_index);

console.info(
	JSON.stringify(
		{
			id: row.id,
			projectId: row.project_id,
			release: row.release,
			repoFullName: github.repoFullName,
			mode: testMode ? 'test' : 'live',
			before: {
				verification: parsed.verification ?? null,
				indexedPaths: beforePathIndex.success ? indexedPathCount(beforePathIndex.data.paths) : 0,
			},
			after: {
				verification: resolved.verification,
				indexedPaths: indexedPathCount(pathIndex.paths),
			},
		},
		null,
		2,
	),
);

if (testMode) {
	const outputDir = join(import.meta.dir, '.rasputin', row.id);
	await mkdir(outputDir, { recursive: true });
	const outputPath = join(outputDir, 'resolved-manifest.json');
	await writeFile(
		outputPath,
		JSON.stringify(
			{
				id: row.id,
				organization_id: row.organization_id,
				project_id: row.project_id,
				release: row.release,
				repo_full_name: github.repoFullName,
				before: {
					verification: parsed.verification ?? null,
					path_index: row.path_index,
				},
				after: {
					verification: resolved.verification,
					path_index: pathIndex,
					sources: resolved.manifest.sources,
					source_roots: resolved.manifest.sourceRoots ?? null,
				},
			},
			null,
			2,
		),
	);
	console.info(`Wrote ${outputPath}`);
} else {
	await InstrumentationManifests.mergeUpsert({
		organizationId: row.organization_id,
		projectId: row.project_id,
		release: row.release,
		manifest: resolved.manifest,
	});

	console.info(`Updated instrumentation manifest ${row.id}`);
}

await db.destroy();

process.exit(0);
