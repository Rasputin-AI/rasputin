import type Stripe from 'stripe';

export class FakeStripeInvalidRequestError extends Error {
	readonly type = 'invalid_request_error';

	constructor(
		message: string,
		readonly code?: string,
	) {
		super(message);
		this.name = 'StripeInvalidRequestError';
	}
}

export class ClosedInvoiceError extends FakeStripeInvalidRequestError {
	constructor() {
		super('The invoice is no longer a draft');
	}
}

export const stripeInvoiceCreatedEvent = (input: {
	invoiceId: string;
	customer: string;
	billingReason: 'subscription_cycle' | 'subscription_cancel';
	linePeriodStart: Date;
}): Stripe.Event =>
	({
		type: 'invoice.created',
		data: {
			object: {
				id: input.invoiceId,
				object: 'invoice',
				status: 'draft',
				billing_reason: input.billingReason,
				customer: input.customer,
				lines: {
					object: 'list',
					data: [
						{
							object: 'line_item',
							period: {
								start: Math.floor(input.linePeriodStart.getTime() / 1000),
								end: Math.floor(input.linePeriodStart.getTime() / 1000),
							},
							parent: {
								type: 'subscription_item_details',
								subscription_item_details: { proration: false },
							},
						},
					],
					has_more: false,
				},
			},
		},
	}) as Stripe.Event;

export const stripeSubscriptionUpdatedEvent = (input: {
	subscriptionId: string;
	created: Date;
}): Stripe.Event =>
	({
		type: 'customer.subscription.updated',
		created: Math.floor(input.created.getTime() / 1000),
		data: {
			object: {
				id: input.subscriptionId,
				object: 'subscription',
				items: {
					object: 'list',
					data: [
						{
							object: 'subscription_item',
							price: { id: 'price_scale' },
							current_period_start: Math.floor(input.created.getTime() / 1000),
						},
					],
				},
			},
			previous_attributes: {
				items: {
					data: [
						{
							price: { id: 'price_pro' },
							current_period_start: Math.floor(input.created.getTime() / 1000),
						},
					],
				},
			},
		},
	}) as Stripe.Event;

export const stripeSubscriptionDeletedEvent = (input: {
	subscriptionId: string;
	customer: string;
	periodStart: Date;
}): Stripe.Event =>
	({
		type: 'customer.subscription.deleted',
		data: {
			object: {
				id: input.subscriptionId,
				object: 'subscription',
				customer: input.customer,
				items: {
					object: 'list',
					data: [
						{
							object: 'subscription_item',
							current_period_start: Math.floor(input.periodStart.getTime() / 1000),
						},
					],
				},
			},
		},
	}) as Stripe.Event;

export type FakeInvoiceItem = {
	id: string;
	customer: string;
	amount: number;
	invoice: string | null;
	metadata: Record<string, string>;
	idempotencyKey: string;
};

export type FakeInvoice = {
	id: string;
	customer: string;
	status: string;
	auto_advance: boolean;
	billing_reason?: string;
	metadata: Record<string, string>;
	idempotencyKey?: string;
};

export const createFakeStripe = () => {
	let itemSeq = 0;
	let invoiceSeq = 0;
	const items: FakeInvoiceItem[] = [];
	const invoices: FakeInvoice[] = [];
	const createCalls: { amount: number; invoice?: string; idempotencyKey: string }[] = [];
	let createShouldFail: ((input: { idempotencyKey: string }) => Error | null) | null = null;

	let finalizeShouldFail: (() => Error | null) | null = null;
	let retrieveShouldFail: (() => Error | null) | null = null;

	const client = {
		invoiceItems: {
			list: (params: { customer: string }) => ({
				async *[Symbol.asyncIterator]() {
					for (const item of items) {
						if (item.customer === params.customer) yield item;
					}
				},
			}),
			create: async (
				params: {
					customer: string;
					amount: number;
					invoice?: string;
					metadata?: Record<string, string>;
				},
				opts?: { idempotencyKey?: string },
			) => {
				const idempotencyKey = opts?.idempotencyKey ?? '';
				createCalls.push({
					amount: params.amount,
					invoice: params.invoice,
					idempotencyKey,
				});
				const injected = createShouldFail?.({ idempotencyKey }) ?? null;
				if (injected) throw injected;
				if (params.invoice) {
					const invoice = invoices.find((row) => row.id === params.invoice);
					if (invoice?.status !== 'draft') throw new ClosedInvoiceError();
				}
				const existing = items.find((item) => item.idempotencyKey === idempotencyKey);
				if (existing) return existing;
				const item: FakeInvoiceItem = {
					id: `ii_${++itemSeq}`,
					customer: params.customer,
					amount: params.amount,
					invoice: params.invoice ?? null,
					metadata: params.metadata ?? {},
					idempotencyKey,
				};
				items.push(item);
				return item;
			},
			update: async (id: string, params: { invoice?: string }) => {
				const item = items.find((row) => row.id === id);
				if (!item) throw new Error(`unknown invoice item ${id}`);
				if (params.invoice) {
					const invoice = invoices.find((row) => row.id === params.invoice);
					if (invoice?.status !== 'draft') throw new ClosedInvoiceError();
					item.invoice = params.invoice;
				}
				return item;
			},
			retrieve: async (id: string) => {
				const item = items.find((row) => row.id === id);
				if (!item) throw new Error(`unknown invoice item ${id}`);
				return item;
			},
		},
		invoices: {
			create: async (
				params: {
					customer: string;
					auto_advance?: boolean;
					metadata?: Record<string, string>;
					billing_reason?: string;
				},
				opts?: { idempotencyKey?: string },
			) => {
				const idempotencyKey = opts?.idempotencyKey;
				if (idempotencyKey) {
					const existing = invoices.find((invoice) => invoice.idempotencyKey === idempotencyKey);
					if (existing) return existing;
				}
				const invoice: FakeInvoice = {
					id: `in_${++invoiceSeq}`,
					customer: params.customer,
					status: 'draft',
					auto_advance: params.auto_advance ?? false,
					billing_reason: params.billing_reason,
					metadata: params.metadata ?? {},
					idempotencyKey,
				};
				invoices.push(invoice);
				return invoice;
			},
			retrieve: async (id: string) => {
				const injected = retrieveShouldFail?.() ?? null;
				if (injected) throw injected;
				const invoice = invoices.find((row) => row.id === id);
				if (!invoice) {
					throw new FakeStripeInvalidRequestError(`No such invoice: '${id}'`, 'resource_missing');
				}
				return invoice;
			},
			finalizeInvoice: async (id: string) => {
				const injected = finalizeShouldFail?.() ?? null;
				if (injected) throw injected;
				const invoice = invoices.find((row) => row.id === id);
				if (!invoice) throw new Error(`unknown invoice ${id}`);
				invoice.status = 'open';
				invoice.auto_advance = true;
				return invoice;
			},
			update: async (id: string, params: { auto_advance?: boolean }) => {
				const invoice = invoices.find((row) => row.id === id);
				if (!invoice) throw new Error(`unknown invoice ${id}`);
				if (params.auto_advance != null) invoice.auto_advance = params.auto_advance;
				return invoice;
			},
			list: (params: { customer: string; status?: string; limit?: number }) => {
				const data = invoices.filter((invoice) => {
					if (invoice.customer !== params.customer) return false;
					if (params.status != null && invoice.status !== params.status) return false;
					return true;
				});
				return {
					data,
					async *[Symbol.asyncIterator]() {
						for (const invoice of data) yield invoice;
					},
				};
			},
			addLines: async (invoiceId: string, params: { lines: { invoice_item?: string }[] }) => {
				const invoice = invoices.find((row) => row.id === invoiceId);
				if (invoice?.status !== 'draft') throw new ClosedInvoiceError();
				for (const line of params.lines) {
					if (!line.invoice_item) continue;
					const item = items.find((row) => row.id === line.invoice_item);
					if (!item) throw new Error(`unknown invoice item ${line.invoice_item}`);
					item.invoice = invoiceId;
				}
				return invoice;
			},
			listLineItems: (invoiceId: string, _opts?: { limit?: number }) => ({
				async *[Symbol.asyncIterator]() {
					for (const item of items) {
						if (item.invoice === invoiceId) yield item;
					}
				},
			}),
		},
	};

	return {
		client,
		items,
		invoices,
		createCalls,
		reset: () => {
			itemSeq = 0;
			invoiceSeq = 0;
			items.length = 0;
			invoices.length = 0;
			createCalls.length = 0;
			createShouldFail = null;
			finalizeShouldFail = null;
			retrieveShouldFail = null;
		},
		seedInvoice: (input: {
			id: string;
			customer: string;
			status?: string;
			billingReason?: string;
			metadata?: Record<string, string>;
		}) => {
			invoices.push({
				id: input.id,
				customer: input.customer,
				status: input.status ?? 'draft',
				auto_advance: false,
				billing_reason: input.billingReason,
				metadata: input.metadata ?? {},
			});
		},
		failNextFinalize: () => {
			finalizeShouldFail = () => {
				finalizeShouldFail = null;
				return new Error('finalize failed');
			};
		},
		failNextCreateWith: (error: Error) => {
			createShouldFail = () => {
				createShouldFail = null;
				return error;
			};
		},
		failNextRetrieve: () => {
			retrieveShouldFail = () => {
				retrieveShouldFail = null;
				return new Error('retrieve failed');
			};
		},
	};
};
