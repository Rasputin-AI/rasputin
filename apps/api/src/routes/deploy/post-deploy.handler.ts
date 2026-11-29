import { Environment } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectApiKeyPlugin, res } from '@/plugins';
import { logger } from '~core/logger';
import { db } from '~db';
import { notifyMissingDeployRelease } from '~integrations/server';
import { enqueueAlertDeployDetected, enqueueResolutionForCreatedDeploy } from '~queues';
import { rememberDeployTip, resolveDeploy } from '../ingest/lib';

const reqDTO = t.Object({
	release: t.Optional(t.String()),
	environment: Environment,
});

const resDTO = t.Object({
	ok: t.Literal(true),
	deployId: t.Nullable(t.String()),
	projectId: t.String(),
	organizationId: t.String(),
});

const { guard, plugin } = projectApiKeyPlugin;
export const postDeployHandler = new Elysia().use(plugin).post(
	'/',
	async ({ projectId, organizationId, res, body, contextId }) => {
		const release = body.release?.trim();
		const environment = body.environment;

		if (!release) {
			void notifyMissingDeployRelease({ organizationId, projectId, contextId }).catch((error) => {
				logger.error('Failed to send missing-release notification', contextId, { error });
			});

			return res.ok({
				ok: true,
				deployId: null,
				projectId,
				organizationId,
			});
		}

		const result = await db.transaction().execute(async (trx) =>
			resolveDeploy(trx, {
				organizationId,
				projectId,
				release,
				environment,
				at: new Date(),
				contextId,
			}),
		);

		if (!result.deployId) {
			return res.badRequest('Could not resolve deploy');
		}

		if (result.isTip) {
			rememberDeployTip(projectId, environment, release, result.deployId);
		}

		if (result.created) {
			// Deploy row is already committed. A Redis blip must not 500 the SDK.
			try {
				await enqueueResolutionForCreatedDeploy(result.deployId);
			} catch (error) {
				logger.error('Failed to enqueue after deploy create', contextId, { error });
			}
		}

		if (result.needsAlert) {
			try {
				await enqueueAlertDeployDetected(result.deployId);
			} catch (error) {
				logger.error('Failed to enqueue deploy notification', contextId, { error });
			}
		}

		return res.ok({
			ok: true,
			deployId: result.deployId,
			projectId,
			organizationId,
		});
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
