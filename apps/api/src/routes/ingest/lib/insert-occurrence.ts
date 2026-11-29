import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { IngestEvent } from '~core/data-types';
import type { DB } from '~db';
import { toJsonb } from '~db/helpers';
import type { OccurrenceSampleReason } from '~db/schemas';
import { runtimeStatePersistenceMetrics } from './runtime-state-persistence';
import { withRuntimeThrowLocation } from './with-runtime-throw-location';

type InsertOccurrenceInput = {
	organizationId: string;
	projectId: string;
	errorGroupId: string;
	deployId: string;
	event: IngestEvent;
	occurredAt: Date;
	sampleReason: OccurrenceSampleReason;
};

export const insertOccurrence = async (
	trx: Transaction<DB>,
	input: InsertOccurrenceInput,
): Promise<string> => {
	const { organizationId, projectId, errorGroupId, deployId, event, occurredAt, sampleReason } =
		input;
	const release = event.release.trim();
	const message = event.message.trim();
	const runtimeState = event.runtime_state
		? withRuntimeThrowLocation(event.runtime_state, event.stack_frames)
		: null;

	const row = await trx
		.insertInto(TABLES.Occurrence)
		.values({
			organization_id: organizationId,
			project_id: projectId,
			error_group_id: errorGroupId,
			deploy_id: deployId,
			release,
			environment: event.environment,
			origin: event.origin,
			sample_reason: sampleReason,
			message,
			stack_frames: toJsonb(event.stack_frames),
			request_method: event.request?.method ?? null,
			request_route: event.request?.route ?? null,
			request_status: event.request?.status ?? null,
			occurred_at: occurredAt,
			resolution: event.resolution,
		})
		.returning(['id'])
		.executeTakeFirstOrThrow();

	if (runtimeState) {
		await trx
			.insertInto(TABLES.OccurrenceRuntimeState)
			.values({
				occurrence_id: row.id,
				organization_id: organizationId,
				project_id: projectId,
				state: toJsonb(runtimeState),
				...runtimeStatePersistenceMetrics(runtimeState),
			})
			.execute();
	}

	return row.id;
};
