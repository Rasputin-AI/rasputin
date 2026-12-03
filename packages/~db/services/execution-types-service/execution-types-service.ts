import { deleteStaleExecutionTypes } from './lib/delete-stale-execution-types';
import { ensureExecutionType } from './lib/ensure-execution-type';
import { findExecutionType } from './lib/find-execution-type';

export class ExecutionTypes {
	static deleteStale = deleteStaleExecutionTypes;
	static ensure = ensureExecutionType;
	static find = findExecutionType;
}
