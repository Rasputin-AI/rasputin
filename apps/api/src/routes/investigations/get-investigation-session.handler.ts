import { InvestigationSessionSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { loadInvestigationSession } from './lib/load-investigation-session';
import { loadInvestigationWorkspace } from './lib/load-investigation-workspace';

const paramsDTO = t.Object({
	investigationId: t.String(),
});

const reqDTO = t.Object({
	before: t.Optional(t.String({ pattern: '^\\d+$' })),
});

const resDTO = InvestigationSessionSchema;

const { guard, plugin } = organizationPlugin;
export const getInvestigationSessionHandler = new Elysia().use(plugin).get(
	'/:investigationId/session',
	async ({ organizationId, res, params, query }) => {
		const { investigationId } = params;

		const result = await loadInvestigationWorkspace({
			investigationId,
			organizationId,
		});

		if (result.status === 'not_found') {
			return res.notFound('Investigation not found.');
		}

		return res.ok(await loadInvestigationSession(result.workspace, query.before));
	},
	{
		...guard,
		params: paramsDTO,
		query: reqDTO,
		response: res(resDTO),
	},
);
