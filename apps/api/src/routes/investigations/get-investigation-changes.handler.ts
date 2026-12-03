import { InvestigationChangesSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { logger } from '~core/logger';
import { loadInvestigationChanges } from './lib/load-investigation-changes';

const paramsDTO = t.Object({
	investigationId: t.String(),
});

const reqDTO = t.Object({
	revisionId: t.Optional(t.String()),
});

const resDTO = InvestigationChangesSchema;

const { guard, plugin } = organizationPlugin;
export const getInvestigationChangesHandler = new Elysia().use(plugin).get(
	'/:investigationId/changes',
	async ({ organizationId, res, params, query, contextId }) => {
		const { investigationId } = params;

		try {
			const changes = await loadInvestigationChanges({
				investigationId,
				organizationId,
				revisionId: query.revisionId,
			});

			if (!changes) return res.notFound('Investigation not found.');

			return res.ok(changes);
		} catch (error) {
			logger.error('Failed to load investigation changes', contextId, { investigationId, error });

			return res.unavailable('Could not load the investigation changes.');
		}
	},
	{
		...guard,
		params: paramsDTO,
		query: reqDTO,
		response: res(resDTO),
	},
);
