import { Stripe as StripeClient } from 'stripe';
import env from '~env';

let client: StripeClient | undefined;

export const initStripeClient = async (): Promise<void> => {
	if (!env.features.stripe) return;

	const secretKey = env.stripe.SECRET_KEY;
	if (!secretKey) throw new Error('STRIPE_SECRET_KEY is not set');

	client = new StripeClient(secretKey);
};

export const getStripeClient = (): StripeClient => {
	if (!client) throw new Error('Stripe is not initialized');
	return client;
};
