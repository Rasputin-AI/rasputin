import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const organizationCreditLedgerKindSchema = z.enum([
	'included_grant',
	'included_expire',
	'purchase',
	'debit',
	'hold',
	'hold_release',
	'refund',
]);

const organizationCreditLedgerBucketSchema = z.enum(['included', 'purchased']);

const organizationCreditLedgerSourceSchema = z.enum(['period', 'topup', 'llm', 'sandbox', 'hold']);

const organizationCreditLedgerSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	kind: organizationCreditLedgerKindSchema,
	bucket: organizationCreditLedgerBucketSchema,
	source: organizationCreditLedgerSourceSchema,
	amount_usd: z.coerce.number(),
	idempotency_key: z.string().min(1),
	investigation_id: textIdSchema.nullable(),
	conversation_message_id: textIdSchema.nullable(),
	stripe_checkout_session_id: z.string().min(1).nullable(),
	created_at: dateSchema,
});

export type OrganizationCreditLedgerKind = z.infer<typeof organizationCreditLedgerKindSchema>;
export type OrganizationCreditLedgerBucket = z.infer<typeof organizationCreditLedgerBucketSchema>;
export type OrganizationCreditLedgerSource = z.infer<typeof organizationCreditLedgerSourceSchema>;
export type OrganizationCreditLedgerSchema = z.infer<typeof organizationCreditLedgerSchema>;
