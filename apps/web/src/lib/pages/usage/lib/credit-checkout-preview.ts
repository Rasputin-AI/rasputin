import { chargeCentsFromCreditUsd } from '~core/lib/charge-cents-from-credit-usd';

export const creditCheckoutPreview = (creditUsd: number) => {
	const creditCents = Math.round(creditUsd * 100);
	const chargeCents = chargeCentsFromCreditUsd(creditUsd);

	return {
		creditUsd,
		feeUsd: (chargeCents - creditCents) / 100,
		chargeUsd: chargeCents / 100,
	};
};
