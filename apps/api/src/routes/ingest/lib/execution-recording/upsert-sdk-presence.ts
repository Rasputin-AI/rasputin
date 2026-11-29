import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { toJsonb } from '~db/helpers';
import type { Environment } from '~db/schemas/schema-primitives';

export const upsertSdkInstance = async (
	executor: Kysely<DB>,
	input: {
		organizationId: string;
		projectId: string;
		instanceId: string;
		environment: Environment;
		sdkName: string;
		sdkVersion: string;
		release: string;
		pid: number | null;
		startedAt: Date;
		lastSeenAt: Date;
		reportedMode: 'full' | 'adaptive';
		reportedSettings: unknown;
		capabilities: string[];
	},
) => {
	await executor
		.insertInto(TABLES.SdkInstance)
		.values({
			project_id: input.projectId,
			instance_id: input.instanceId,
			organization_id: input.organizationId,
			environment: input.environment,
			sdk_name: input.sdkName,
			sdk_version: input.sdkVersion,
			release: input.release,
			pid: input.pid,
			started_at: input.startedAt,
			last_seen_at: input.lastSeenAt,
			reported_mode: input.reportedMode,
			reported_settings: toJsonb(input.reportedSettings),
			capabilities: input.capabilities,
		})
		.onConflict((oc) =>
			oc.columns(['project_id', 'instance_id']).doUpdateSet({
				environment: input.environment,
				sdk_name: input.sdkName,
				sdk_version: input.sdkVersion,
				release: input.release,
				pid: input.pid,
				started_at: input.startedAt,
				last_seen_at: input.lastSeenAt,
				reported_mode: input.reportedMode,
				reported_settings: toJsonb(input.reportedSettings),
				capabilities: input.capabilities,
			}),
		)
		.execute();
};
