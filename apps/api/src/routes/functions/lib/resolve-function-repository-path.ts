import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { InstrumentationManifestSourceFile } from '~core/data-types';
import { normalizeRepoFilePath } from '~core/lib';
import {
	joinManifestSourceRoot,
	lookupManifestRepositoryPath,
} from '~core/lib/runtime-replay/manifest-path-index';
import type { DB } from '~db';
import {
	functionIdentityDescriptorSchema,
	functionMetricsSourceRangeSchema,
} from '~db/schemas/function-metrics-declaration-schema';
import { InstrumentationManifests, ProjectIntegrations } from '~db/services';
import { Github } from '~integrations/server';

type ResolveFunctionRepositoryPathInput = {
	projectId: string;
	organizationId: string;
	logicalKey: string;
	release: string;
	contextId: string;
};

type GithubRepositorySourceFailureReason =
	| 'not_found'
	| 'ambiguous'
	| 'invalid_mapping'
	| 'github_unavailable'
	| 'commit_not_found';

type ResolveFunctionRepositoryPathReason =
	| 'function_not_found'
	| 'source_location_missing'
	| 'github_not_configured'
	| 'source_not_found'
	| 'source_ambiguous'
	| 'source_invalid_mapping'
	| 'source_github_unavailable'
	| 'source_commit_not_found';

type ResolveFunctionRepositoryPathResult =
	| { ok: true; path: string }
	| { ok: false; reason: ResolveFunctionRepositoryPathReason };

const githubSourceFailureReason = (
	reason: GithubRepositorySourceFailureReason,
): ResolveFunctionRepositoryPathReason => {
	switch (reason) {
		case 'not_found':
			return 'source_not_found';
		case 'ambiguous':
			return 'source_ambiguous';
		case 'invalid_mapping':
			return 'source_invalid_mapping';
		case 'github_unavailable':
			return 'source_github_unavailable';
		case 'commit_not_found':
			return 'source_commit_not_found';
	}
};

export const resolveFunctionRepositoryPath = async (
	database: Kysely<DB>,
	input: ResolveFunctionRepositoryPathInput,
): Promise<ResolveFunctionRepositoryPathResult> => {
	const fn = await database
		.selectFrom(TABLES.Function)
		.innerJoin(TABLES.Project, 'project.id', 'functions.project_id')
		.where('functions.project_id', '=', input.projectId)
		.where('project.organization_id', '=', input.organizationId)
		.where('functions.logical_key', '=', input.logicalKey)
		.where('functions.release', '=', input.release)
		.select(['functions.descriptor', 'functions.source_range'])
		.executeTakeFirst();

	if (!fn) return { ok: false, reason: 'function_not_found' };

	if (!functionMetricsSourceRangeSchema.safeParse(fn.source_range).success) {
		return { ok: false, reason: 'source_location_missing' };
	}

	const parsed = functionIdentityDescriptorSchema.safeParse(fn.descriptor);
	if (!parsed.success) return { ok: false, reason: 'source_location_missing' };

	const descriptor = parsed.data;
	if (descriptor.identity_kind !== 'stable') {
		return { ok: false, reason: 'source_location_missing' };
	}

	const packageName = descriptor.package_name ?? undefined;
	const requested = { path: descriptor.path, ...(packageName ? { packageName } : {}) };
	const index = await InstrumentationManifests.findPathIndexByKey({
		projectId: input.projectId,
		release: input.release,
	});

	const mapped =
		lookupManifestRepositoryPath(index, requested) ??
		joinManifestSourceRoot(index?.sourceRoots, requested) ??
		(descriptor.source_basis === 'repository' ? normalizeRepoFilePath(descriptor.path) : undefined);

	const github = await ProjectIntegrations.getGithubWriteContext(
		input.projectId,
		input.organizationId,
		input.contextId,
	);
	if (!github) return { ok: false, reason: 'github_not_configured' };

	const source: InstrumentationManifestSourceFile = {
		packageRelativePath: descriptor.path,
		...(packageName ? { packageName } : {}),
		...(mapped ? { repositoryPath: mapped } : {}),
	};

	const resolution = await Github.resolveRepositorySource({
		source,
		sourceRoots: index?.sourceRoots,
		repoFullName: github.repoFullName,
		release: input.release,
		client: Github.forInstallation(github.installationId),
	});

	if (!('path' in resolution)) {
		return { ok: false, reason: githubSourceFailureReason(resolution.reason) };
	}

	return { ok: true, path: resolution.path };
};
