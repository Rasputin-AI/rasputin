import type { BillingBlockCode, BillingPlanName } from '~core/constants';

export type AiWorkGate = { ok: true } | { ok: false; code: BillingBlockCode };

export type OrganizationWallet = {
	usageExempt: boolean;
	entitled: boolean;
	plan: BillingPlanName;
	subscriptionStatus: string | null;
	includedUsd: number;
	topupUsd: number;
	investigationUsd: number;
	conversationUsd: number;
	sandboxUsd: number;
	spentUsd: number;
	remainingUsd: number;
	includedAvailableUsd: number;
	purchasedAvailableUsd: number;
};

export const gateAiWork = (wallet: OrganizationWallet): AiWorkGate => {
	if (wallet.usageExempt) return { ok: true };
	if (wallet.remainingUsd <= 0) return { ok: false, code: 'insufficient_usage' };
	return { ok: true };
};
