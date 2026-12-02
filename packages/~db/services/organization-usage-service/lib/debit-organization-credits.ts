import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { roundUsd, splitCreditDebit } from '~core/lib';
import type { DB } from '../../..';
import type { OrganizationCreditLedgerSource } from '../../../schemas/organization-credit-ledger-schema';
import { grantIncludedPeriod } from './grant-included-period';
import { usageExempt } from './usage-exempt';

export const debitOrganizationCredits = async (
	trx: Transaction<DB>,
	input: {
		organizationId: string;
		amountUsd: number;
		source: Extract<OrganizationCreditLedgerSource, 'llm' | 'sandbox'>;
		idempotencyKey: string;
		investigationId?: string | null;
		conversationMessageId?: string | null;
		now?: Date;
	},
): Promise<{ ok: true } | { ok: false; code: 'insufficient_usage'; deductedUsd: number }> => {
	if (!Number.isFinite(input.amountUsd) || input.amountUsd < 0) {
		return { ok: false, code: 'insufficient_usage', deductedUsd: 0 };
	}

	const amountUsd = roundUsd(input.amountUsd);
	if (amountUsd <= 0) return { ok: true };

	await grantIncludedPeriod(trx, input.organizationId, input.now);

	const organization = await trx
		.selectFrom(TABLES.Organization)
		.select('usage_exempt')
		.where('id', '=', input.organizationId)
		.executeTakeFirst();

	if (!organization) return { ok: false, code: 'insufficient_usage', deductedUsd: 0 };
	if (usageExempt(organization.usage_exempt)) return { ok: true };

	const account = await trx
		.selectFrom(TABLES.OrganizationCreditAccount)
		.select(['included_available_usd', 'purchased_available_usd'])
		.where('organization_id', '=', input.organizationId)
		.forUpdate()
		.executeTakeFirst();

	if (!account) return { ok: false, code: 'insufficient_usage', deductedUsd: 0 };

	const prior = await trx
		.selectFrom(TABLES.OrganizationCreditLedger)
		.select('id')
		.where('idempotency_key', 'in', [
			`${input.idempotencyKey}:included`,
			`${input.idempotencyKey}:purchased`,
		])
		.executeTakeFirst();
	// Partial debit already wrote :included. Recalculating after a top-up would charge the forgiven remainder.
	if (prior) return { ok: true };

	const split = splitCreditDebit(
		Number(account.included_available_usd),
		Number(account.purchased_available_usd),
		amountUsd,
	);

	if (split.includedUsd <= 0 && split.purchasedUsd <= 0) {
		// Consume the idempotency key so a later top-up cannot charge this already-absorbed work.
		await trx
			.insertInto(TABLES.OrganizationCreditLedger)
			.values({
				organization_id: input.organizationId,
				kind: 'debit',
				bucket: 'included',
				source: input.source,
				amount_usd: 0,
				idempotency_key: `${input.idempotencyKey}:included`,
				investigation_id: input.investigationId ?? null,
				conversation_message_id: input.conversationMessageId ?? null,
			})
			.onConflict((conflict) => conflict.column('idempotency_key').doNothing())
			.execute();
		return { ok: false, code: 'insufficient_usage', deductedUsd: 0 };
	}

	const includedInserted =
		split.includedUsd > 0
			? await trx
					.insertInto(TABLES.OrganizationCreditLedger)
					.values({
						organization_id: input.organizationId,
						kind: 'debit',
						bucket: 'included',
						source: input.source,
						amount_usd: split.includedUsd,
						idempotency_key: `${input.idempotencyKey}:included`,
						investigation_id: input.investigationId ?? null,
						conversation_message_id: input.conversationMessageId ?? null,
					})
					.onConflict((conflict) => conflict.column('idempotency_key').doNothing())
					.returning('id')
					.executeTakeFirst()
			: undefined;

	const purchasedInserted =
		split.purchasedUsd > 0
			? await trx
					.insertInto(TABLES.OrganizationCreditLedger)
					.values({
						organization_id: input.organizationId,
						kind: 'debit',
						bucket: 'purchased',
						source: input.source,
						amount_usd: split.purchasedUsd,
						idempotency_key: `${input.idempotencyKey}:purchased`,
						investigation_id: input.investigationId ?? null,
						conversation_message_id: input.conversationMessageId ?? null,
					})
					.onConflict((conflict) => conflict.column('idempotency_key').doNothing())
					.returning('id')
					.executeTakeFirst()
			: undefined;

	const includedUsd = includedInserted ? split.includedUsd : 0;
	const purchasedUsd = purchasedInserted ? split.purchasedUsd : 0;
	if (includedUsd === 0 && purchasedUsd === 0) return { ok: true };

	await trx
		.updateTable(TABLES.OrganizationCreditAccount)
		.set({
			included_available_usd: sql`included_available_usd - ${includedUsd}`,
			purchased_available_usd: sql`purchased_available_usd - ${purchasedUsd}`,
		})
		.where('organization_id', '=', input.organizationId)
		.execute();

	if (!split.ok) {
		return {
			ok: false,
			code: 'insufficient_usage',
			deductedUsd: roundUsd(split.includedUsd + split.purchasedUsd),
		};
	}

	return { ok: true };
};
