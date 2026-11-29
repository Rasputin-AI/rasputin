import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import {
	lookupManifestRepositoryPath,
	type ManifestPathIndex,
} from '~core/lib/runtime-replay/manifest-path-index';
import { db } from '~db';
import {
	type RuntimeExecutionState,
	runtimeExecutionStateSchema,
} from '~db/schemas/occurrence-runtime-state-schema';
import { type StackFrame, stackFrameSchema } from '~db/schemas/occurrence-schema';
import type { Environment } from '~db/schemas/schema-primitives';
import { InstrumentationManifests, ProjectIntegrations } from '~db/services';
import type { Json } from '~db/types';

type InvestigationToolkit = {
	slug: string;
	displayName: string;
	composioConnectedAccountId: string;
};

export type InvestigationContext = {
	investigationId: string;
	organizationId: string;
	projectId: string;
	projectName: string;
	triggerReason: string;
	createdAt: Date;
	repoFullName: string;
	githubInstallationId: number;
	release: string;
	environment: Environment;
	errorGroup: {
		id: string;
		message: string;
		errorType: string;
		errorCode: string | null;
		culprit: string | null;
		firstSeenAt: string;
		lastSeenAt: string;
		occurrenceCount: number;
	};
	occurrence: {
		id: string;
		message: string;
		occurredAt: string;
		release: string;
		origin: 'server' | 'client';
		stackFrames: StackFrame[];
		request: {
			method: string | null;
			route: string | null;
			status: number | null;
		};
	} | null;
	runtimeState: RuntimeExecutionState | null;
	toolkits: InvestigationToolkit[];
};

type LoadInvestigationContextResult =
	| { ok: true; context: InvestigationContext }
	| {
			ok: false;
			reason: 'missing_project' | 'missing_github' | 'missing_deploy' | 'missing_error_group';
	  };

const parseRuntimeState = (value: Json): RuntimeExecutionState | null => {
	const parsed = runtimeExecutionStateSchema.safeParse(value);
	return parsed.success ? parsed.data : null;
};

const loadSelectedOccurrence = async (input: {
	errorGroupId: string;
	deployId: string;
	release: string;
	createdAt: Date;
	regressedAt: Date | null;
	triggerReason: string;
}) => {
	let query = db
		.selectFrom(TABLES.Occurrence)
		.leftJoin(
			TABLES.OccurrenceRuntimeState,
			`${TABLES.OccurrenceRuntimeState}.occurrence_id`,
			`${TABLES.Occurrence}.id`,
		)
		.select([
			`${TABLES.Occurrence}.id`,
			`${TABLES.Occurrence}.message`,
			`${TABLES.Occurrence}.occurred_at`,
			`${TABLES.Occurrence}.release`,
			`${TABLES.Occurrence}.origin`,
			`${TABLES.Occurrence}.stack_frames`,
			`${TABLES.Occurrence}.request_method`,
			`${TABLES.Occurrence}.request_route`,
			`${TABLES.Occurrence}.request_status`,
			`${TABLES.OccurrenceRuntimeState}.state as runtime_state`,
		])
		.where(`${TABLES.Occurrence}.error_group_id`, '=', input.errorGroupId)
		.where(`${TABLES.Occurrence}.occurred_at`, '<=', input.createdAt);

	if (input.triggerReason === 'regression' && input.regressedAt) {
		query = query.where(`${TABLES.Occurrence}.occurred_at`, '>=', input.regressedAt);
	}

	return query
		.orderBy(
			sql`CASE WHEN ${sql.ref(`${TABLES.Occurrence}.deploy_id`)} = ${input.deployId} THEN 0 ELSE 1 END`,
		)
		.orderBy(
			sql`CASE WHEN ${sql.ref(`${TABLES.Occurrence}.release`)} = ${input.release} THEN 0 ELSE 1 END`,
		)
		.orderBy(
			sql`CASE WHEN ${sql.ref(`${TABLES.OccurrenceRuntimeState}.state`)} IS NULL THEN 1 ELSE 0 END`,
		)
		.orderBy(
			sql`CASE WHEN ${sql.ref(`${TABLES.OccurrenceRuntimeState}.capture_completeness`)} = ${'complete'} THEN 0 ELSE 1 END`,
		)
		.orderBy(`${TABLES.Occurrence}.occurred_at`, 'desc')
		.limit(1)
		.executeTakeFirst();
};

export const loadInvestigationContext = async (
	investigationId: string,
	contextId: string,
): Promise<LoadInvestigationContextResult> => {
	const investigation = await db
		.selectFrom(TABLES.Investigation)
		.selectAll()
		.where('id', '=', investigationId)
		.executeTakeFirst();

	if (!investigation) {
		throw new Error(`Investigation not found: ${investigationId}`);
	}

	const [project, github, deploy, errorGroup, toolkitRows] = await Promise.all([
		db
			.selectFrom(TABLES.Project)
			.select(['name'])
			.where('id', '=', investigation.project_id)
			.executeTakeFirst(),
		ProjectIntegrations.getGithubWriteContext(
			investigation.project_id,
			investigation.organization_id,
			contextId,
		),
		db
			.selectFrom(TABLES.Deploy)
			.select(['id', 'release', 'environment'])
			.where('id', '=', investigation.deploy_id)
			.where('project_id', '=', investigation.project_id)
			.executeTakeFirst(),
		db
			.selectFrom(TABLES.ErrorGroup)
			.select([
				'id',
				'message',
				'error_type',
				'error_code',
				'culprit',
				'first_seen_at',
				'last_seen_at',
				'occurrence_count',
				'regressed_at',
			])
			.where('id', '=', investigation.error_group_id)
			.where('project_id', '=', investigation.project_id)
			.executeTakeFirst(),
		db
			.selectFrom(TABLES.ProjectToolkitBinding)
			.innerJoin(
				TABLES.OrganizationToolkitConnection,
				'organization_toolkit_connection.id',
				'project_toolkit_binding.organization_toolkit_connection_id',
			)
			.select([
				'organization_toolkit_connection.toolkit_slug',
				'organization_toolkit_connection.display_name',
				'organization_toolkit_connection.composio_connected_account_id',
			])
			.where('project_toolkit_binding.project_id', '=', investigation.project_id)
			.execute(),
	]);

	if (!project) return { ok: false, reason: 'missing_project' };
	if (!github) return { ok: false, reason: 'missing_github' };
	if (!deploy) return { ok: false, reason: 'missing_deploy' };
	if (!errorGroup) return { ok: false, reason: 'missing_error_group' };

	const occurrenceRow = await loadSelectedOccurrence({
		errorGroupId: investigation.error_group_id,
		deployId: investigation.deploy_id,
		release: deploy.release,
		createdAt: investigation.created_at,
		regressedAt: errorGroup.regressed_at,
		triggerReason: investigation.trigger_reason,
	});

	const frames = occurrenceRow
		? stackFrameSchema.array().safeParse(occurrenceRow.stack_frames)
		: null;

	let runtimeState = occurrenceRow?.runtime_state
		? parseRuntimeState(occurrenceRow.runtime_state)
		: null;

	const pathIndex = occurrenceRow
		? await InstrumentationManifests.findPathIndexByKey({
				projectId: investigation.project_id,
				release: occurrenceRow.release,
			})
		: null;

	const stackFrames = (frames?.success ? frames.data : []).map((frame) =>
		withFrameRepositoryPath(frame, pathIndex),
	);

	if (runtimeState) runtimeState = withRuntimeRepositoryPaths(runtimeState, pathIndex);

	return {
		ok: true,
		context: {
			investigationId: investigation.id,
			organizationId: investigation.organization_id,
			projectId: investigation.project_id,
			projectName: project.name,
			triggerReason: investigation.trigger_reason,
			createdAt: investigation.created_at,
			repoFullName: github.repoFullName,
			githubInstallationId: github.installationId,
			release: deploy.release,
			environment: deploy.environment,
			errorGroup: {
				id: errorGroup.id,
				message: errorGroup.message,
				errorType: errorGroup.error_type,
				errorCode: errorGroup.error_code,
				culprit: errorGroup.culprit,
				firstSeenAt: errorGroup.first_seen_at.toISOString(),
				lastSeenAt: errorGroup.last_seen_at.toISOString(),
				occurrenceCount: Number(errorGroup.occurrence_count),
			},
			occurrence: occurrenceRow
				? {
						id: occurrenceRow.id,
						message: occurrenceRow.message,
						occurredAt: occurrenceRow.occurred_at.toISOString(),
						release: occurrenceRow.release,
						origin: occurrenceRow.origin,
						stackFrames,
						request: {
							method: occurrenceRow.request_method,
							route: occurrenceRow.request_route,
							status: occurrenceRow.request_status,
						},
					}
				: null,
			runtimeState,
			toolkits: toolkitRows.map((row) => ({
				slug: row.toolkit_slug,
				displayName: row.display_name,
				composioConnectedAccountId: row.composio_connected_account_id,
			})),
		},
	};
};

const repositoryPathFor = (
	pathIndex: ManifestPathIndex | null,
	source:
		| { packageName?: string; packageRelativePath?: string; repositoryPath?: string }
		| undefined,
	fallback?: string,
): string | undefined => {
	if (source?.repositoryPath) return source.repositoryPath;
	const path = source?.packageRelativePath ?? fallback;
	if (!path || !pathIndex) return undefined;
	return lookupManifestRepositoryPath(pathIndex, {
		path,
		...(source?.packageName ? { packageName: source.packageName } : {}),
	});
};

const withFrameRepositoryPath = (
	frame: StackFrame,
	pathIndex: ManifestPathIndex | null,
): StackFrame => {
	const repositoryPath = repositoryPathFor(pathIndex, frame.source, frame.filename);
	if (!repositoryPath) return frame;
	return {
		...frame,
		source: {
			packageRelativePath: frame.source?.packageRelativePath ?? frame.filename,
			...frame.source,
			repositoryPath,
		},
	};
};

const withRuntimeRepositoryPaths = (
	runtimeState: RuntimeExecutionState,
	pathIndex: ManifestPathIndex | null,
): RuntimeExecutionState => {
	if (!pathIndex) return runtimeState;
	return {
		...runtimeState,
		functions: runtimeState.functions.map((definition) => {
			if (!definition.source) return definition;
			const repositoryPath = repositoryPathFor(pathIndex, definition.source);
			if (!repositoryPath) return definition;
			return { ...definition, source: { ...definition.source, repositoryPath } };
		}),
		events: runtimeState.events.map((event) => {
			if (event.type !== 'function_throw' || !event.throwLocation) return event;
			const location = event.throwLocation;
			const repositoryPath = repositoryPathFor(pathIndex, location.source, location.file);
			if (!repositoryPath) return event;
			return {
				...event,
				throwLocation: {
					...location,
					file: repositoryPath,
					source: {
						packageRelativePath: location.source?.packageRelativePath ?? location.file,
						...location.source,
						repositoryPath,
					},
				},
			};
		}),
	};
};
