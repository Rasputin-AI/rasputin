const STRIPE_CARD_PERCENT = 0.029;
const STRIPE_CARD_FIXED_CENTS = 30;

export const chargeCentsFromCreditUsd = (creditUsd: number): number => {
	const creditCents = Math.round(creditUsd * 100);
	return Math.ceil((creditCents + STRIPE_CARD_FIXED_CENTS) / (1 - STRIPE_CARD_PERCENT));
};
