import { cancelSession } from './lib/cancel-session';
import { createRecordingSessionForUser } from './lib/create-recording-session-for-user';
import { deleteEndedSessions } from './lib/delete-ended-sessions';
import { expireElapsedSessions } from './lib/expire-elapsed-sessions';
import { expireSessionIfElapsed } from './lib/expire-session-if-elapsed';
import { findLatestSessionForType } from './lib/find-latest-session-for-type';
import { insertSession } from './lib/insert-session';
import { listActiveSessionExpiries } from './lib/list-active-session-expiries';
import { listActiveSessions } from './lib/list-active-sessions';
import { listEndedSessionIds } from './lib/list-ended-session-ids';
import { listLatestSessionsForTypes } from './lib/list-latest-sessions-for-types';
import { loadSessionForUpload } from './lib/load-session-for-upload';
import { markCompleteSession } from './lib/mark-complete-session';
import { sessionAcceptsUpload } from './lib/session-accepts-upload';

export class ExecutionRecordingSessions {
	static acceptsUpload = sessionAcceptsUpload;
	static cancel = cancelSession;
	static createForUser = createRecordingSessionForUser;
	static deleteEnded = deleteEndedSessions;
	static expireElapsed = expireElapsedSessions;
	static expireIfElapsed = expireSessionIfElapsed;
	static findLatestForType = findLatestSessionForType;
	static insert = insertSession;
	static listActive = listActiveSessions;
	static listActiveExpiries = listActiveSessionExpiries;
	static listEndedIds = listEndedSessionIds;
	static listLatestForTypes = listLatestSessionsForTypes;
	static loadForUpload = loadSessionForUpload;
	static markComplete = markCompleteSession;
}
