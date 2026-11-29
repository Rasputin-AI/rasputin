import { deleteExpiredActivation } from './lib/delete-expired-activations';
import { listActiveActivations } from './lib/list-active-activations';
import { listExpiredActivationKeys } from './lib/list-expired-activation-keys';
import { reapExpiredActivations } from './lib/reap-expired-activations';
import { upsertActivation } from './lib/upsert-activation';

export class ExecutionRecordingActivations {
	static deleteExpired = deleteExpiredActivation;
	static listActive = listActiveActivations;
	static listExpiredKeys = listExpiredActivationKeys;
	static reapExpired = reapExpiredActivations;
	static upsert = upsertActivation;
}
