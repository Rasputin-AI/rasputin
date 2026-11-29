import { Elysia } from 'elysia';
import type { BillingBlockCode } from '~core/constants';

export const resPlugin = new Elysia({ name: 'res.plugin' }).resolve({ as: 'global' }, ({ set }) => {
	const success = <TPayload>(payload: TPayload) => ({
		status: 'success' as const,
		payload,
	});

	const toErrorBody = (message: string) => {
		return typeof message === 'string' ? { message } : message;
	};

	const res = {
		ok: <TPayload>(payload: TPayload) => {
			set.status = 200;
			return success(payload);
		},
		badRequest: <TMessage>(message: TMessage) => {
			set.status = 400;
			return { message };
		},
		unauthorized: <TMessage>(message: TMessage) => {
			set.status = 401;
			return { message };
		},
		forbidden: (message: string) => {
			set.status = 403;
			return toErrorBody(message);
		},
		paymentRequired: (body: { message: string; code: BillingBlockCode }) => {
			set.status = 402;
			return body;
		},
		notFound: <TMessage>(message: TMessage) => {
			set.status = 404;
			return { message };
		},
		conflict: <TMessage>(message: TMessage) => {
			set.status = 409;
			return { message };
		},
		unavailable: <TMessage>(message: TMessage) => {
			set.status = 503;
			return { message };
		},
		serverError: <TMessage>(message: TMessage) => {
			set.status = 500;
			return { message };
		},
	};

	return { res };
});
