import { TABLES } from '~core/constants';
import { db } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { enqueueAlertRegression, enqueueAlertValidGroup, enqueueTriageErrorGroup } from '~queues';

type IngestDetectionGroup = {
	errorGroupId: string;
	created: boolean;
	environment: Environment;
};

type MergedDetectionGroup = {
	errorGroupId: string;
	created: boolean;
	seenProduction: boolean;
};

export const enqueueIngestDetection = async (
	groups: IngestDetectionGroup[],
	projectId: string,
): Promise<void> => {
	const byId = new Map<string, MergedDetectionGroup>();

	for (const group of groups) {
		const existing = byId.get(group.errorGroupId);
		if (!existing) {
			byId.set(group.errorGroupId, {
				errorGroupId: group.errorGroupId,
				created: group.created,
				seenProduction: group.environment === 'production',
			});

			continue;
		}

		existing.created = existing.created || group.created;
		existing.seenProduction = existing.seenProduction || group.environment === 'production';
	}

	const existingProductionIds: string[] = [];

	for (const group of byId.values()) {
		if (group.created) {
			await enqueueTriageErrorGroup(group.errorGroupId, projectId);
			continue;
		}

		if (group.seenProduction) existingProductionIds.push(group.errorGroupId);
	}

	if (existingProductionIds.length === 0) return;

	const pending = await db
		.selectFrom(TABLES.ErrorGroup)
		.select(['id', 'classification', 'error_alerted_at', 'regressed_at'])
		.where('id', 'in', existingProductionIds)
		.execute();

	for (const row of pending) {
		if (
			row.regressed_at &&
			(row.error_alerted_at === null || row.error_alerted_at < row.regressed_at)
		) {
			await enqueueAlertRegression(row.id);
			continue;
		}

		if (row.classification === 'valid' && row.error_alerted_at === null) {
			await enqueueAlertValidGroup(row.id);
		}
	}
};
