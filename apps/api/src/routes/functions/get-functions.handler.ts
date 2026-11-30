import {
	Environment,
	FunctionListActivity,
	FunctionListPayload,
	FunctionListRange,
	FunctionListSort,
} from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { db } from '~db';
import { FunctionMetrics } from '~db/services';

const reqDTO = t.Object({
	environment: Environment,
	range: FunctionListRange,
	sort: FunctionListSort,
	activity: FunctionListActivity,
	from: t.Optional(t.String({ format: 'date-time' })),
	to: t.Optional(t.String({ format: 'date-time' })),
	q: t.Optional(t.String({ maxLength: 200 })),
	named: t.Optional(t.Boolean()),
	cursor: t.Optional(t.String({ minLength: 1, maxLength: 2048 })),
	executionTypeId: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
});

const { guard, plugin } = userPlugin;
export const getFunctionsHandler = new Elysia().use(plugin).get(
	'/:projectId',
	async ({ session, res, params, query }) => {
		if (!session.activeOrganizationId) return res.badRequest('No organization selected');
		const organizationId = session.activeOrganizationId;

		const input = FunctionMetrics.resolveListQuery(
			{
				projectId: params.projectId,
				environment: query.environment,
				range: query.range,
				sort: query.sort,
				q: query.q?.trim() ?? '',
				named: query.named,
				activity: query.activity,
				from: query.from,
				to: query.to,
				executionTypeId: query.executionTypeId,
			},
			query.cursor,
		);

		if (!input) return res.badRequest('Invalid time window or cursor');

		return res.ok(await FunctionMetrics.list(db, { ...input, organizationId }));
	},
	{
		...guard,
		params: t.Object({ projectId: t.String() }),
		query: reqDTO,
		response: res(FunctionListPayload),
	},
);
