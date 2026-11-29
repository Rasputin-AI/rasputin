import { countRecordingsBySession } from './lib/count-recordings-by-session';
import { deleteStaleRecordings } from './lib/delete-stale-recordings';
import { findRecordingForReplay } from './lib/find-recording-for-replay';
import { getRecordingForUser } from './lib/get-recording-for-user';
import { insertExecutionRecording } from './lib/insert-execution-recording';
import { listRecordingSummariesForType } from './lib/list-recording-summaries-for-type';
import { listRecordingsForUser } from './lib/list-recordings-for-user';
import { listStaleRecordingIds } from './lib/list-stale-recording-ids';

export class ExecutionRecordings {
	static countBySession = countRecordingsBySession;
	static deleteStale = deleteStaleRecordings;
	static findForReplay = findRecordingForReplay;
	static getForUser = getRecordingForUser;
	static insert = insertExecutionRecording;
	static listForUser = listRecordingsForUser;
	static listStaleIds = listStaleRecordingIds;
	static listSummariesForType = listRecordingSummariesForType;
}
