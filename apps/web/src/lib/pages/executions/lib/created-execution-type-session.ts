import type { CreateExecutionRecordingSessionPayload, ExecutionTypeDetail } from '~core/data-types';

export const createdExecutionTypeSession = (
	created: CreateExecutionRecordingSessionPayload,
	seenBySdk: boolean,
): NonNullable<ExecutionTypeDetail['session']> => ({
	id: created.id,
	status: created.status,
	requested_count: created.requested_count,
	received_count: 0,
	expires_at: created.expires_at,
	created_at: new Date(),
	seen_by_sdk: seenBySdk,
});
