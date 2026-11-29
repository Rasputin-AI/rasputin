import env from '~env';
import { getStripeClient, initStripeClient } from './lib/init-stripe-client';
import { invoiceStorageOverage } from './lib/invoice-storage-overage';
import { invoiceStorageOverageFromStripeEvent } from './lib/invoice-storage-overage-from-stripe-event';

export class Stripe {
	static init = initStripeClient;
	static getClient = getStripeClient;
	static invoiceStorageOverage = invoiceStorageOverage;
	static invoiceStorageOverageFromStripeEvent = invoiceStorageOverageFromStripeEvent;
}

await Stripe.init();

export const stripeClient = env.features.stripe ? Stripe.getClient() : undefined;
