import { z } from 'zod';
import { nullableDateSchema, textIdSchema } from './schema-primitives';

const subscriptionSchema = z.object({
	id: textIdSchema,
	plan: z.string().min(1),
	referenceId: textIdSchema,
	stripeCustomerId: z.string().nullable(),
	stripeSubscriptionId: z.string().nullable(),
	status: z.enum([
		'active',
		'canceled',
		'incomplete',
		'incomplete_expired',
		'past_due',
		'paused',
		'trialing',
		'unpaid',
	]),
	periodStart: nullableDateSchema,
	periodEnd: nullableDateSchema,
	trialStart: nullableDateSchema,
	trialEnd: nullableDateSchema,
	cancelAtPeriodEnd: z.boolean().nullable(),
	cancelAt: nullableDateSchema,
	canceledAt: nullableDateSchema,
	endedAt: nullableDateSchema,
	seats: z.number().int().nullable(),
	billingInterval: z.string().nullable(),
	stripeScheduleId: z.string().nullable(),
	planChangedAt: nullableDateSchema,
});

export type SubscriptionSchema = z.infer<typeof subscriptionSchema>;
