import { runCleanupResolvedWorkspaces } from './run-cleanup-resolved-workspaces';
import { runDailyBillingSweep } from './run-daily-billing-sweep';
import { runPruneSweep } from './run-prune-sweep';
import { runSilenceResolutionSweep } from './run-silence-resolution-sweep';

export const runDailySweep = async (): Promise<void> => {
	await runPruneSweep();
	await runSilenceResolutionSweep();
	// Resolution cleans up immediately; existing maintenance retries interrupted cleanup.
	await runCleanupResolvedWorkspaces();
	await runDailyBillingSweep();
};
