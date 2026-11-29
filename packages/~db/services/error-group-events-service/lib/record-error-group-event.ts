import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { toJsonb } from '../../../helpers';
import type {
	ErrorGroupClassification,
	ErrorGroupSeverity,
} from '../../../schemas/error-group-schema';
import type { ResolvedVia } from '../../../schemas/schema-primitives';

type RecordErrorGroupEventInput =
	| {
			type: 'fix_deployed';
			organizationId: string;
			errorGroupId: string;
			investigationId: string;
			payload: { via: ResolvedVia; deploy_id: string; still_occurring: boolean };
	  }
	| {
			type: 'triaged';
			organizationId: string;
			errorGroupId: string;
			payload: {
				classification: ErrorGroupClassification;
				severity: ErrorGroupSeverity;
				headline: string | null;
			};
	  }
	| {
			type: 'resolved';
			organizationId: string;
			errorGroupId: string;
			investigationId: string | null;
			payload: { via: ResolvedVia; deploy_id: string | null; occurrence_count: number };
	  }
	| {
			type: 'reopened';
			organizationId: string;
			errorGroupId: string;
			investigationId: string | null;
			payload: { deploy_id: string | null; occurrence_count: number };
	  };

export const recordErrorGroupEvent = async (
	trx: Transaction<DB>,
	event: RecordErrorGroupEventInput,
): Promise<void> => {
	await trx
		.insertInto(TABLES.ErrorGroupEvent)
		.values({
			organization_id: event.organizationId,
			error_group_id: event.errorGroupId,
			investigation_id: event.type === 'triaged' ? null : (event.investigationId ?? null),
			type: event.type,
			payload: toJsonb(event.payload),
		})
		.execute();
};
