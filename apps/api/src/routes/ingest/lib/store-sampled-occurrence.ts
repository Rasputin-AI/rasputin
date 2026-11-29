import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { IngestEvent } from '~core/data-types';
import type { DB } from '~db';
import type { Environment, OccurrenceSampleReason } from '~db/schemas';
import { displayCulpritFromFrames } from './display-culprit-from-frames';
import { insertOccurrence } from './insert-occurrence';
import type { createBatchSampleCache } from './sampling/batch-sample-cache';
import { decideSample } from './sampling/decide-sample';
import { readSampleState } from './sampling/read-sample-state';

export const storeSampledOccurrence = async (
	trx: Transaction<DB>,
	input: {
		organizationId: string;
		projectId: string;
		event: IngestEvent;
		errorGroupId: string;
		created: boolean;
		reopened: boolean;
		deployId: string;
		release: string;
		occurredAt: Date;
		wireCulprit: string | null;
		sampleKey: string;
		sampleCache: ReturnType<typeof createBatchSampleCache>;
	},
): Promise<{ release: string; environment: Environment } | null> => {
	const release = input.release.trim();

	const sampleState = await input.sampleCache.get(
		input.sampleKey,
		release,
		input.event.environment,
		() => readSampleState(trx, input.errorGroupId),
	);

	const decision = decideSample(sampleState);

	let sampleReason: OccurrenceSampleReason | null = null;
	if (decision.store) sampleReason = decision.reason;
	else if (input.reopened) sampleReason = 'regression';
	if (!sampleReason) return null;

	if (input.created) {
		const culprit = displayCulpritFromFrames(input.event.stack_frames) ?? input.wireCulprit;
		if (culprit !== input.wireCulprit) {
			await trx
				.updateTable(TABLES.ErrorGroup)
				.set({ culprit })
				.where('id', '=', input.errorGroupId)
				.execute();
		}
	}

	await insertOccurrence(trx, {
		organizationId: input.organizationId,
		projectId: input.projectId,
		errorGroupId: input.errorGroupId,
		deployId: input.deployId,
		event: input.event,
		occurredAt: input.occurredAt,
		sampleReason,
	});

	return { release, environment: input.event.environment };
};
