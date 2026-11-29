import { QUEUE_JOBS } from '~core/constants';
import { addJob } from '../add-job';
import type { SandboxCleanupJobData } from '../job-data';
import { sandboxCleanupQueue } from '../queues/sandbox-cleanup-queue';

const inFlight = new Set([
	'active',
	'delayed',
	'paused',
	'prioritized',
	'waiting',
	'waiting-children',
]);

export const sandboxCleanupJobId = (machineId: string): string =>
	`${QUEUE_JOBS.CleanupSandbox}#${machineId}`;

export const enqueueSandboxCleanup = async (
	machineId: string,
	organizationId: string,
): Promise<void> => {
	const jobId = sandboxCleanupJobId(machineId);

	const existing = await sandboxCleanupQueue.getJob(jobId);
	if (existing) {
		const state = await existing.getState();
		if (inFlight.has(state)) return;
		await existing.remove();
	}

	await addJob(
		sandboxCleanupQueue,
		QUEUE_JOBS.CleanupSandbox,
		{ machineId, organizationId } satisfies SandboxCleanupJobData,
		{ jobId },
	);
};
