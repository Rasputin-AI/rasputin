import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import type { ResolvedVia } from '~db/schemas/schema-primitives';
import { ErrorGroupEvents } from '~db/services';
import type { ResolutionState } from '~db/types';

type RegressionPrior = {
	id: string;
	resolution_state: string;
	resolved_by_investigation_id: string | null;
	resolved_in_deploy_id: string | null;
	occurrence_count: number | string | bigint;
};

const wasResolved = sql`${sql.ref(`${TABLES.ErrorGroup}.resolution_state`)} = 'resolved'`;

const qualifiesAsPostFixDeploy = (occurrenceDeployId: string) => {
	const deployId = sql`${occurrenceDeployId}`;
	return sql<boolean>`
	${sql.ref(`${TABLES.ErrorGroup}.resolved_in_deploy_id`)} IS NOT NULL
	AND (
		${deployId} = ${sql.ref(`${TABLES.ErrorGroup}.resolved_in_deploy_id`)}
		OR EXISTS (
			SELECT 1
			FROM ${sql.table(TABLES.Deploy)} AS occ_deploy
			INNER JOIN ${sql.table(TABLES.Deploy)} AS fix_deploy
				ON fix_deploy.id = ${sql.ref(`${TABLES.ErrorGroup}.resolved_in_deploy_id`)}
			WHERE occ_deploy.id = ${deployId}
				AND occ_deploy.first_seen_at >= fix_deploy.first_seen_at
		)
	)
`;
};

const qualifiesViaRegressionGrace = (occurredAt: Date) => sql<boolean>`
	${sql.ref(`${TABLES.ErrorGroup}.resolved_in_deploy_id`)} IS NULL
	AND ${sql.ref(`${TABLES.ErrorGroup}.regression_armed_at`)} IS NOT NULL
	AND ${occurredAt} >= ${sql.ref(`${TABLES.ErrorGroup}.regression_armed_at`)}
`;

export const shouldRegressAny = (occurrenceDeployIds: string[], occurredAt: Date) => {
	if (occurrenceDeployIds.length === 0) return sql<boolean>`false`;
	const postFix = occurrenceDeployIds.map((id) => qualifiesAsPostFixDeploy(id));
	return sql<boolean>`
		${wasResolved}
		AND (
			${qualifiesViaRegressionGrace(occurredAt)}
			OR ${sql.join(postFix, sql` OR `)}
		)
	`;
};

export const shouldRegress = (occurrenceDeployId: string, occurredAt: Date) =>
	shouldRegressAny([occurrenceDeployId], occurredAt);

export const occurrenceWouldRegress = async (
	executor: Transaction<DB>,
	errorGroupId: string,
	projectId: string,
	deployId: string,
	occurredAt: Date,
): Promise<boolean> => {
	const row = await executor
		.selectFrom(TABLES.ErrorGroup)
		.select(shouldRegress(deployId, occurredAt).as('regress'))
		.where('id', '=', errorGroupId)
		.where('project_id', '=', projectId)
		.executeTakeFirst();
	return row?.regress === true;
};

const clearIfRegressed = <T>(regress: ReturnType<typeof shouldRegressAny>, column: string) => {
	return sql<T | null>`CASE WHEN ${regress} THEN NULL ELSE ${sql.ref(`${TABLES.ErrorGroup}.${column}`)} END`;
};

export const errorGroupRegressionSet = (
	regress: ReturnType<typeof shouldRegressAny>,
	occurredAt: Date,
	deployId: string,
) => {
	const deployIdSql = sql`${deployId}`;

	return {
		resolution_state: sql<ResolutionState>`CASE WHEN ${regress} THEN 'open' ELSE ${sql.ref(`${TABLES.ErrorGroup}.resolution_state`)} END`,
		resolved_by_investigation_id: clearIfRegressed<string>(regress, 'resolved_by_investigation_id'),
		resolved_in_deploy_id: clearIfRegressed<string>(regress, 'resolved_in_deploy_id'),
		resolved_via: clearIfRegressed<ResolvedVia>(regress, 'resolved_via'),
		resolved_at: clearIfRegressed<Date>(regress, 'resolved_at'),
		regression_armed_at: clearIfRegressed<Date>(regress, 'regression_armed_at'),
		regressed_at: sql<Date | null>`CASE WHEN ${regress} THEN ${occurredAt} ELSE ${sql.ref(`${TABLES.ErrorGroup}.regressed_at`)} END`,
		regressed_in_deploy_id: sql<
			string | null
		>`CASE WHEN ${regress} THEN ${deployIdSql} ELSE ${sql.ref(`${TABLES.ErrorGroup}.regressed_in_deploy_id`)} END`,
	};
};

export const recordReopenedIfFlipped = async (
	trx: Transaction<DB>,
	prior: RegressionPrior | undefined,
	nextResolutionState: string,
	organizationId: string,
): Promise<boolean> => {
	const reopened =
		prior !== undefined && prior.resolution_state === 'resolved' && nextResolutionState === 'open';

	if (!reopened) return false;

	await ErrorGroupEvents.record(trx, {
		type: 'reopened',
		organizationId,
		errorGroupId: prior.id,
		investigationId: prior.resolved_by_investigation_id,
		payload: {
			deploy_id: prior.resolved_in_deploy_id,
			occurrence_count: Number(prior.occurrence_count),
		},
	});

	return true;
};

export const loadErrorGroupRegressionPrior = async (
	trx: Transaction<DB>,
	groupId: string,
): Promise<(RegressionPrior & { organization_id: string }) | undefined> => {
	return trx
		.selectFrom(TABLES.ErrorGroup)
		.select([
			'id',
			'organization_id',
			'resolution_state',
			'resolved_by_investigation_id',
			'resolved_in_deploy_id',
			'occurrence_count',
		])
		.where('id', '=', groupId)
		.forUpdate()
		.executeTakeFirst();
};
