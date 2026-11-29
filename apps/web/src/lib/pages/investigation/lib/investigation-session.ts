import { api } from '~api';
import { isBillingBlockCode } from '~core/lib/is-billing-block-code';

export const fetchInvestigationSession = async (investigationId: string, before?: string) => {
	const { data, error } = await api
		.investigations({ investigationId })
		.session.get({ query: { before } });

	return {
		session: data?.payload ?? null,
		status: error?.status,
		message: error?.value.message ?? 'Could not load this conversation.',
	};
};

export const sendInvestigationMessage = async (investigationId: string, text: string) => {
	const { error } = await api.investigations({ investigationId }).session.messages.post({ text });

	if (!error) return { ok: true as const };

	const rawCode = 'code' in error.value ? error.value.code : undefined;

	return {
		ok: false as const,
		message: error.value.message ?? 'Could not send your message.',
		code: isBillingBlockCode(rawCode) ? rawCode : undefined,
	};
};

export const stopInvestigationTurn = async (investigationId: string) => {
	const { error } = await api.investigations({ investigationId }).session.abort.post();

	if (error) {
		throw new Error(error.value.message ?? 'Could not stop the agent.');
	}
};
