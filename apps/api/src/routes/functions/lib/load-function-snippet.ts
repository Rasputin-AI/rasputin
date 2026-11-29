import type { Kysely } from 'kysely';
import { loadProjectCodeSnippet } from '@/lib/load-project-code-snippet';
import { TABLES } from '~core/constants';
import type { CodeSnippetResult, InstrumentationManifestSourceFile } from '~core/data-types';
import { lookupManifestRepositoryPath } from '~core/lib/runtime-replay/manifest-path-index';
import type { DB } from '~db';
import {
	functionIdentityDescriptorSchema,
	functionMetricsSourceRangeSchema,
} from '~db/schemas/function-metrics-declaration-schema';
import { InstrumentationManifests, ProjectIntegrations } from '~db/services';
import type { GithubWriteContext } from '~db/services/project-integrations-service/lib/github-write-context';
import { Github } from '~integrations/server';

type LoadFunctionSnippetInput = {
	projectId: string;
	organizationId: string;
	logicalKey: string;
	release: string;
	contextId: string;
};

export const loadFunctionSnippet = async (
	database: Kysely<DB>,
	input: LoadFunctionSnippetInput,
): Promise<CodeSnippetResult> => {
	const fn = await database
		.selectFrom(TABLES.Function)
		.innerJoin(TABLES.Project, 'project.id', 'functions.project_id')
		.where('functions.project_id', '=', input.projectId)
		.where('project.organization_id', '=', input.organizationId)
		.where('functions.logical_key', '=', input.logicalKey)
		.where('functions.release', '=', input.release)
		.select(['functions.descriptor', 'functions.source_range'])
		.executeTakeFirst();

	if (!fn) return { snippet: null, reason: 'function_not_found' };

	const sourceRange = functionMetricsSourceRangeSchema.safeParse(fn.source_range);
	if (!sourceRange.success) return { snippet: null, reason: 'source_location_missing' };

	const parsed = functionIdentityDescriptorSchema.safeParse(fn.descriptor);
	if (!parsed.success) return { snippet: null, reason: 'source_location_missing' };

	const descriptor = parsed.data;
	if (descriptor.identity_kind !== 'stable') {
		return { snippet: null, reason: 'source_location_missing' };
	}

	const packageName = descriptor.package_name ?? undefined;

	const source: InstrumentationManifestSourceFile = {
		packageRelativePath: descriptor.path,
		...(packageName ? { packageName } : {}),
	};

	const index = await InstrumentationManifests.findPathIndexByKey({
		projectId: input.projectId,
		release: input.release,
	});

	let path =
		descriptor.source_basis === 'repository'
			? descriptor.path
			: lookupManifestRepositoryPath(index, { path: descriptor.path, packageName });

	let github: GithubWriteContext | undefined;

	if (!path) {
		const context = await ProjectIntegrations.getGithubWriteContext(
			input.projectId,
			input.organizationId,
			input.contextId,
		);
		if (!context) return { snippet: null, reason: 'github_not_configured' };

		github = context;
		const resolution = await Github.resolveRepositorySource({
			source,
			sourceRoots: index?.sourceRoots,
			repoFullName: github.repoFullName,
			release: input.release,
			client: Github.forInstallation(github.installationId),
		});
		if (!('path' in resolution)) return { snippet: null, reason: `source_${resolution.reason}` };

		path = resolution.path;
	}

	return loadProjectCodeSnippet({
		...input,
		path,
		targetLine: sourceRange.data.start_line,
		github,
	});
};
