import { Environment, ErrorGroupDetailSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { buildErrorGroupDetail } from './lib';

const paramsDTO = t.Object({
	errorGroupId: t.String(),
});

const queryDTO = t.Object({
	environment: Environment,
});

const resDTO = ErrorGroupDetailSchema;

const { guard, plugin } = userPlugin;
export const getErrorGroupHandler = new Elysia().use(plugin).get(
	'/:errorGroupId',
	async ({ session, res, params, query, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { errorGroupId } = params;

		logger.info('Fetching error group', contextId, { errorGroupId });

		const detail = await buildErrorGroupDetail(
			errorGroupId,
			session.activeOrganizationId,
			query.environment,
			contextId,
		);

		if (!detail) {
			return res.notFound('Error group not found');
		}

		logger.info('Error group fetched', contextId, { errorGroupId });

		return res.ok(detail);
	},
	{ ...guard, params: paramsDTO, query: queryDTO, response: res(resDTO) },
);
