import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { loadMcpConsentContext } from './lib/load-mcp-consent-context';

const reqDTO = t.Object({
	oauth_query: t.String(),
});

const accountDTO = t.Object({
	email: t.String(),
	name: t.String(),
});

const clientDTO = t.Object({
	name: t.Union([t.String(), t.Null()]),
	redirectHost: t.String(),
	logoUri: t.Union([t.String(), t.Null()]),
});

const resDTO = t.Union([
	t.Object({ type: t.Literal('invalid') }),
	t.Object({
		type: t.Literal('ready'),
		account: accountDTO,
		client: clientDTO,
		canRead: t.Boolean(),
		canWrite: t.Boolean(),
		continuedAccess: t.Boolean(),
	}),
]);

const { guard, plugin } = userPlugin;
export const loadMcpConsentContextHandler = new Elysia().use(plugin).post(
	'/context',
	async ({ body, request, user, res }) => {
		return res.ok(
			await loadMcpConsentContext({
				oauthQuery: body.oauth_query,
				headers: request.headers,
				account: { email: user.email, name: user.name },
			}),
		);
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
