import { countRecordingsBySession } from './lib/count-recordings-by-session';
import { deleteStaleRecordings } from './lib/delete-stale-recordings';
import { findRecordingForReplay } from './lib/find-recording-for-replay';
import { insertExecutionRecording } from './lib/insert-execution-recording';
import { listRecordingSummariesForType } from './lib/list-recording-summaries-for-type';
import { listStaleRecordingIds } from './lib/list-stale-recording-ids';

export class ExecutionRecordings {
	static countBySession = countRecordingsBySession;
	static deleteStale = deleteStaleRecordings;
	static findForReplay = findRecordingForReplay;
	static insert = insertExecutionRecording;
	static listStaleIds = listStaleRecordingIds;
	static listSummariesForType = listRecordingSummariesForType;
}
