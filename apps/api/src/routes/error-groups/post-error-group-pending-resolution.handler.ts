import {
	ErrorGroupPendingResolutionSchema,
	SetErrorGroupPendingResolutionBodySchema,
} from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { ErrorGroups } from '~db/services';

const paramsDTO = t.Object({
	errorGroupId: t.String(),
});

const reqDTO = SetErrorGroupPendingResolutionBodySchema;

const resDTO = ErrorGroupPendingResolutionSchema;

const { guard, plugin } = userPlugin;
export const postErrorGroupPendingResolutionHandler = new Elysia().use(plugin).post(
	'/:errorGroupId/pendingResolution',
	async ({ session, res, params, body, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { errorGroupId } = params;

		const group = await db
			.selectFrom(TABLES.ErrorGroup)
			.select('id')
			.where('id', '=', errorGroupId)
			.where('organization_id', '=', session.activeOrganizationId)
			.executeTakeFirst();

		if (!group) {
			return res.notFound('Error not found.');
		}

		if (body.type === 'commit' && !body.commitSha) {
			return res.badRequest('commitSha is required when type is commit.');
		}

		logger.info('Setting pending resolution for error group', contextId, {
			errorGroupId,
			type: body.type,
		});

		const result = await ErrorGroups.setPendingResolution(errorGroupId, body, contextId);

		if (result.status === 'not_found') {
			return res.notFound('Error not found.');
		}
		if (result.status === 'not_open') {
			return res.badRequest('Only open errors can be marked for deploy resolution.');
		}
		if (result.status === 'invalid_commit_sha') {
			return res.badRequest('commitSha must be a valid git commit SHA.');
		}

		return res.ok({
			pending_resolution_type: result.pendingResolutionType,
			pending_resolution_commit_sha: result.pendingResolutionCommitSha,
			pending_resolution_requested_at: result.pendingResolutionRequestedAt,
		});
	},
	{ ...guard, params: paramsDTO, body: reqDTO, response: res(resDTO) },
);
