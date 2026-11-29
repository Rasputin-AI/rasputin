import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import { isUniqueViolation } from '../../../helpers';

export const fulfillTopup = async (
	input: {
		organizationId: string;
		stripeCheckoutSessionId: string;
		paidUsd: number;
		creditUsd: number;
	},
	contextId: string,
): Promise<void> => {
	try {
		await db.transaction().execute(async (trx) => {
			await trx
				.insertInto(TABLES.OrganizationUsageTopup)
				.values({
					organization_id: input.organizationId,
					stripe_checkout_session_id: input.stripeCheckoutSessionId,
					paid_usd: input.paidUsd,
					credit_usd: input.creditUsd,
				})
				.execute();

			await trx
				.insertInto(TABLES.OrganizationCreditLedger)
				.values({
					organization_id: input.organizationId,
					kind: 'purchase',
					bucket: 'purchased',
					source: 'topup',
					amount_usd: input.creditUsd,
					idempotency_key: `purchase:${input.stripeCheckoutSessionId}`,
					stripe_checkout_session_id: input.stripeCheckoutSessionId,
				})
				.execute();

			await trx
				.updateTable(TABLES.OrganizationCreditAccount)
				.set({
					purchased_available_usd: sql`purchased_available_usd + ${input.creditUsd}`,
				})
				.where('organization_id', '=', input.organizationId)
				.execute();
		});

		logger.info('Recorded organization usage top-up', contextId, {
			organizationId: input.organizationId,
			stripeCheckoutSessionId: input.stripeCheckoutSessionId,
			paidUsd: input.paidUsd,
			creditUsd: input.creditUsd,
		});
	} catch (error) {
		if (!isUniqueViolation(error)) throw error;
		logger.info('Skipped duplicate organization usage top-up', contextId, {
			organizationId: input.organizationId,
			stripeCheckoutSessionId: input.stripeCheckoutSessionId,
		});
	}
};
