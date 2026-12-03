import { Environment, ErrorGroupDetailSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { logger } from '~core/logger';
import { buildErrorGroupDetail } from './lib';

const paramsDTO = t.Object({
	errorGroupId: t.String(),
});

const queryDTO = t.Object({
	environment: Environment,
});

const resDTO = ErrorGroupDetailSchema;

const { guard, plugin } = organizationPlugin;
export const getErrorGroupHandler = new Elysia().use(plugin).get(
	'/:errorGroupId',
	async ({ organizationId, res, params, query, contextId }) => {
		const { errorGroupId } = params;

		logger.info('Fetching error group', contextId, { errorGroupId });

		const detail = await buildErrorGroupDetail(
			errorGroupId,
			organizationId,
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
