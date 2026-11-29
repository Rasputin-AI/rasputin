import { db } from '~db';
import { ExecutionRecordingSessions } from '~db/services';
import { bumpExecutionRecordingPolicy } from '~integrations/server';

export const expireExecutionRecordingSession = async (
	sessionId: string,
	now = new Date(),
): Promise<void> => {
	const expired = await ExecutionRecordingSessions.expireIfElapsed(db, sessionId, now);
	if (expired) await bumpExecutionRecordingPolicy(expired.projectId, expired.environment);
};
