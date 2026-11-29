import { findSourceFileByKey } from './lib/find-source-file-by-key';
import { upsertSourceFileHit } from './lib/upsert-source-file-hit';
import { upsertSourceFileMiss } from './lib/upsert-source-file-miss';

export class SourceFiles {
	static findByKey = findSourceFileByKey;
	static upsertHit = upsertSourceFileHit;
	static upsertMiss = upsertSourceFileMiss;
}
