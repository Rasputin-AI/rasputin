type SplitCreditDebitResult = {
	ok: boolean;
	includedUsd: number;
	purchasedUsd: number;
};

export const splitCreditDebit = (
	includedAvailableUsd: number,
	purchasedAvailableUsd: number,
	amountUsd: number,
): SplitCreditDebitResult => {
	if (amountUsd <= 0) return { ok: true, includedUsd: 0, purchasedUsd: 0 };

	const includedUsd = Math.min(includedAvailableUsd, amountUsd);
	const purchasedUsd = Math.min(purchasedAvailableUsd, amountUsd - includedUsd);

	return {
		ok: includedUsd + purchasedUsd >= amountUsd,
		includedUsd,
		purchasedUsd,
	};
};
