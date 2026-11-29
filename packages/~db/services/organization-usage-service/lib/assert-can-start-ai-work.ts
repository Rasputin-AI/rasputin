import { logger } from '~core/logger';
import { db } from '../../..';
import { type AiWorkGate, gateAiWork } from './compute-wallet';
import { loadWallet } from './load-wallet';

export const assertCanStartAiWork = async (
	organizationId: string,
	contextId: string,
	now?: Date,
): Promise<AiWorkGate> => {
	const wallet = await db
		.transaction()
		.execute((trx) => loadWallet(trx, organizationId, contextId, now));

	if (!wallet) {
		logger.info('Organization usage wallet not found', contextId, { organizationId });
		return { ok: false, code: 'insufficient_usage' };
	}

	const gate = gateAiWork(wallet);

	logger.info('Checked organization AI work gate', contextId, {
		organizationId,
		ok: gate.ok,
		code: gate.ok ? undefined : gate.code,
		remainingUsd: wallet.remainingUsd,
		usageExempt: wallet.usageExempt,
		entitled: wallet.entitled,
	});

	return gate;
};
