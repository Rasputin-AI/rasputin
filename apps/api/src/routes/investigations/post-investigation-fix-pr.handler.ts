import { InvestigationActionResultSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { formatPublishFixPrMessage, publishInvestigationFixPr } from '@/lib/investigation-fix-pr';
import { res, userPlugin } from '@/plugins';

const paramsDTO = t.Object({
	investigationId: t.String(),
});

const reqDTO = t.Object({ revisionId: t.String({ minLength: 1 }) });

const resDTO = InvestigationActionResultSchema;

const { guard, plugin } = userPlugin;
export const postInvestigationFixPrHandler = new Elysia().use(plugin).post(
	'/:investigationId/fixPr',
	async ({ session, res, params, body, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const result = await publishInvestigationFixPr(
			{
				investigationId: params.investigationId,
				organizationId: session.activeOrganizationId,
				revisionId: body.revisionId,
			},
			contextId,
		);

		const message = formatPublishFixPrMessage(result);

		switch (result.status) {
			case 'created':
			case 'updated':
			case 'existing':
				return res.ok({
					message,
					prUrl: result.prUrl,
					prNumber: result.prNumber,
					prRevisionId: result.revisionId,
					stateChanged: result.status !== 'existing',
				});
			case 'not_found':
				return res.notFound(message);
			case 'not_completed':
			case 'read_only':
			case 'fix_not_ready':
			case 'stale_revision':
			case 'branch_changed':
			case 'pr_closed':
				return res.conflict(message);
			case 'permission_denied':
				return res.forbidden(message);
			case 'github_error':
				return res.unavailable(message);
			default:
				return res.badRequest(message);
		}
	},
	{ ...guard, params: paramsDTO, body: reqDTO, response: res(resDTO) },
);
