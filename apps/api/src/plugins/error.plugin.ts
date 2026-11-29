import { Elysia, type TSchema, t, ValidationError } from 'elysia';
import { redactLoggedRequestUrl } from '@/lib/redact-logged-request-url';
import { logger } from '~core/logger';
import { Slack } from '~integrations/server';

const errorBody = t.Object({ message: t.Optional(t.String()) });

const paymentRequiredBody = t.Object({
	message: t.String(),
	code: t.Literal('insufficient_usage'),
});

export const res = <TPayload extends TSchema>(payloadSchema: TPayload) => ({
	200: t.Object({ status: t.Literal('success'), payload: payloadSchema }),
	400: errorBody,
	401: errorBody,
	402: paymentRequiredBody,
	403: errorBody,
	404: errorBody,
	409: errorBody,
	500: errorBody,
	503: errorBody,
	429: errorBody,
});

export const errorPlugin = new Elysia({ name: 'error.plugin' })
	.decorate('contextId', null as unknown as string)
	.onError({ as: 'global' }, (details) => {
		const { code, error, set, request } = details;
		const requestUrl = redactLoggedRequestUrl(request.url);
		const mcpRequest = new URL(request.url).pathname === '/mcp';

		const contextId = details.contextId ?? logger.createContext();
		logger.populateContext(contextId, { code, requestUrl });

		if (typeof error === 'object' && error !== null && 'stack' in error) {
			logger.populateContext(contextId, { errorStack: error.stack });
		}

		if (typeof error === 'object' && error !== null && 'cause' in error) {
			logger.populateContext(contextId, { errorCause: error.cause });
		}

		if (code === 'NOT_FOUND') {
			logger.debug('Route not found', contextId, { requestUrl });
			return error;
		}

		if (code === 'VALIDATION') {
			const validationDetails =
				error instanceof ValidationError
					? {
							validationType: error.type,
							errors: error.all.map((entry) => ({
								path: entry.path,
								message: entry.message,
								summary: entry.summary,
							})),
						}
					: { message: error.message };

			logger.error('Validation failed', contextId, validationDetails);
			void Slack.sendValidationError({ code, requestUrl, ...validationDetails }, contextId);
		} else {
			logger.error('Encountered server error', contextId, {
				error: error instanceof Error ? error.message : error,
			});
			void Slack.sendError({ code, requestUrl, error }, contextId);
		}

		if (code === 'UNKNOWN') {
			if (mcpRequest) {
				set.status = 500;
				return {
					jsonrpc: '2.0',
					error: { code: -32603, message: 'Internal error' },
					id: null,
				};
			}

			if (
				typeof error === 'object' &&
				error !== null &&
				'statusCode' in error &&
				typeof error.statusCode === 'number'
			) {
				set.status = error.statusCode;
			} else {
				set.status = 500;
			}

			return { status: 'error', message: error.message };
		}
	});
