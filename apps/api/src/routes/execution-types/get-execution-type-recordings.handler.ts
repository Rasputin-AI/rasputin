import { ExecutionRecordingListPayload } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { EXECUTION_RECORDING_LIST_PAGE_SIZE } from '~core/constants';
import { parseRuntimeExecutionKind } from '~core/lib';
import { db } from '~db';
import { ExecutionRecordings, ExecutionTypes } from '~db/services';
import {
	decodeExecutionRecordingListCursor,
	encodeExecutionRecordingListCursor,
} from './lib/execution-recording-list-cursor';

const { guard, plugin } = userPlugin;
export const getExecutionTypeRecordingsHandler = new Elysia().use(plugin).get(
	'/:projectId/:executionTypeId/recordings',
	async ({ session, res, params, query }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const recordingsCursor = query.cursor ? decodeExecutionRecordingListCursor(query.cursor) : null;

		if (query.cursor && !recordingsCursor) return res.badRequest('Invalid cursor');

		const organizationId = session.activeOrganizationId;
		const projectId = params.projectId;

		const typeRow = await ExecutionTypes.find({
			projectId,
			organizationId,
			executionTypeId: params.executionTypeId,
		});

		if (!typeRow) return res.notFound('Execution type not found');

		const recordingRows = await ExecutionRecordings.listSummariesForType(db, {
			projectId,
			organizationId,
			environment: typeRow.environment,
			executionKey: typeRow.execution_key,
			limit: EXECUTION_RECORDING_LIST_PAGE_SIZE,
			cursor: recordingsCursor,
		});

		const last = recordingRows.at(-1);

		return res.ok({
			items: recordingRows.map((row) => ({
				id: row.id,
				outcome: row.outcome === 'error' ? 'error' : 'success',
				kind: parseRuntimeExecutionKind(row.kind),
				request_method: row.request_method,
				request_status: row.request_status,
				duration_ms: row.duration_ms,
				release: row.release,
				created_at: row.created_at,
			})),
			next_cursor:
				recordingRows.length === EXECUTION_RECORDING_LIST_PAGE_SIZE && last
					? encodeExecutionRecordingListCursor({
							createdAt: last.created_at,
							id: last.id,
						})
					: null,
		});
	},
	{
		...guard,
		params: t.Object({ projectId: t.String(), executionTypeId: t.String() }),
		query: t.Object({
			cursor: t.Optional(t.String()),
		}),
		response: res(ExecutionRecordingListPayload),
	},
);
