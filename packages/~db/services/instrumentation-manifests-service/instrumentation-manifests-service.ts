import { acquireInstrumentationManifestUploadReservation } from './lib/acquire-instrumentation-manifest-upload-reservation';
import { findInstrumentationManifestByKey } from './lib/find-instrumentation-manifest-by-key';
import { findInstrumentationManifestPathIndexByKey } from './lib/find-instrumentation-manifest-path-index';
import { findStoredInstrumentationManifestUpload } from './lib/find-stored-instrumentation-manifest-upload';
import { mergeUpsertInstrumentationManifest } from './lib/merge-upsert-instrumentation-manifest';
import { persistInstrumentationManifestUpload } from './lib/persist-instrumentation-manifest-upload';

export class InstrumentationManifests {
	static findByKey = findInstrumentationManifestByKey;
	static findPathIndexByKey = findInstrumentationManifestPathIndexByKey;
	static findStoredUpload = findStoredInstrumentationManifestUpload;
	static acquireUploadReservation = acquireInstrumentationManifestUploadReservation;
	static persistUpload = persistInstrumentationManifestUpload;
	static mergeUpsert = mergeUpsertInstrumentationManifest;
}
