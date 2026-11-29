import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { sanitizeErrorGroupHeadline } from '~core/lib';
import { logger } from '~core/logger';
import type { DB } from '~db';
import { ErrorGroupEvents } from '~db/services';
import type { TriageVerdict } from './triage-verdict-types';

export const applyVerdict = async (
	trx: Transaction<DB>,
	verdict: TriageVerdict,
	now: Date,
	contextId: string,
): Promise<string> => {
	logger.debug('Applying verdict', contextId, { verdict });
	const { group_id, classification, severity, headline } = verdict;
	const sanitizedHeadline = sanitizeErrorGroupHeadline(headline);

	const group = await trx
		.updateTable(TABLES.ErrorGroup)
		.set({
			classification,
			severity,
			headline: sanitizedHeadline,
			triaged_at: now,
			updated_at: now,
		})
		.where('id', '=', group_id)
		.returning(['organization_id'])
		.executeTakeFirstOrThrow();

	await ErrorGroupEvents.record(trx, {
		type: 'triaged',
		organizationId: group.organization_id,
		errorGroupId: group_id,
		payload: {
			classification,
			severity,
			headline: sanitizedHeadline,
		},
	});

	return group.organization_id;
};
