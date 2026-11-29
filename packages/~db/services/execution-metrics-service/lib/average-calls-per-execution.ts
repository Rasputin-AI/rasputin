export const averageCallsPerExecution = (
	startedCalls: bigint,
	startedExecutions: bigint,
): number | null => {
	if (startedExecutions === 0n) return null;
	const average = Number(startedCalls) / Number(startedExecutions);
	return Number.isFinite(average) ? average : null;
};
