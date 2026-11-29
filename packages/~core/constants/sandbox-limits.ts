import { MINUTE_MS } from './ms-per-minute';

export const SANDBOX_MAX_EXEC_TIMEOUT_MS = 2 * MINUTE_MS;
export const SANDBOX_MACHINE_READY_TIMEOUT_MS = 5 * MINUTE_MS;
export const SANDBOX_CHECKPOINT_READY_TIMEOUT_MS = 2 * MINUTE_MS;
export const SANDBOX_SNAPSHOT_READY_TIMEOUT_MS = 10 * MINUTE_MS;
export const SANDBOX_INVESTIGATION_TIMEOUT_MS = 15 * MINUTE_MS;
// Boxd finalizes machine usage ~25 minutes after delete.
export const SANDBOX_CLEANUP_SETTLEMENT_RETRY_MS = 25 * MINUTE_MS;
