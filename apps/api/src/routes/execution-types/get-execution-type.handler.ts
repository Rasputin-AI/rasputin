import { ExecutionTypeDetail } from '@schemas';
import { Elysia, t } from 'elysia';
import { getExecutionRecordingStringCache } from '@/lib/execution-recording-string-cache';
import { res, userPlugin } from '@/plugins';
import { executionRecordingSessionSeenKey } from '~core/constants';
import { parseRuntimeExecutionKind } from '~core/lib';
import { db } from '~db';
import { ExecutionRecordingSessions, ExecutionRecordings, ExecutionTypes } from '~db/services';
import { parseSessionStatus } from './lib/parse-session-status';

const { guard, plugin } = userPlugin;
export const getExecutionTypeHandler = new Elysia().use(plugin).get(
	'/:projectId/:executionTypeId',
	async ({ session, res, params }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const organizationId = session.activeOrganizationId;
		const projectId = params.projectId;

		const typeRow = await ExecutionTypes.find({
			projectId,
			organizationId,
			executionTypeId: params.executionTypeId,
		});

		if (!typeRow) return res.notFound('Execution type not found');

		const sessionRow = await ExecutionRecordingSessions.findLatestForType(db, {
			projectId,
			organizationId,
			environment: typeRow.environment,
			executionKey: typeRow.execution_key,
		});

		const receivedCount = sessionRow
			? ((await ExecutionRecordings.countBySession(db, [sessionRow.id]))[0]?.received ?? 0)
			: 0;

		let seenBySdk = receivedCount > 0;
		if (sessionRow && !seenBySdk) {
			seenBySdk =
				(await getExecutionRecordingStringCache().get(
					executionRecordingSessionSeenKey(sessionRow.id),
				)) === '1';
		}

		return res.ok({
			id: typeRow.id,
			execution_key: typeRow.execution_key,
			environment: typeRow.environment,
			kind: parseRuntimeExecutionKind(typeRow.kind),
			http_method: typeRow.http_method,
			route: typeRow.route,
			name: typeRow.name,
			first_seen_at: typeRow.first_seen_at,
			last_seen_at: typeRow.last_seen_at,
			session: sessionRow
				? {
						id: sessionRow.id,
						status: parseSessionStatus(sessionRow.status),
						requested_count: sessionRow.requested_count,
						received_count: receivedCount,
						expires_at: sessionRow.expires_at,
						created_at: sessionRow.created_at,
						seen_by_sdk: seenBySdk,
					}
				: null,
		});
	},
	{
		...guard,
		params: t.Object({ projectId: t.String(), executionTypeId: t.String() }),
		response: res(ExecutionTypeDetail),
	},
);
