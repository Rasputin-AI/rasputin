type RankableSubscription = {
	id: string;
	status: string;
	periodStart: Date | null;
	periodEnd: Date | null;
};

const entitledRank = (status: string): number => {
	if (status === 'active' || status === 'trialing') return 2;
	if (status === 'past_due') return 1;
	return 0;
};

const time = (value: Date | null | undefined): number =>
	value?.getTime() ?? Number.NEGATIVE_INFINITY;

export const selectEffectiveSubscription = <T extends RankableSubscription>(
	rows: T[],
): T | null => {
	if (rows.length === 0) return null;

	return [...rows].sort((left, right) => {
		const rank = entitledRank(right.status) - entitledRank(left.status);
		if (rank !== 0) return rank;

		const started = time(right.periodStart) - time(left.periodStart);
		if (started !== 0) return started;

		const ended = time(right.periodEnd) - time(left.periodEnd);
		if (ended !== 0) return ended;

		if (left.id === right.id) return 0;
		return left.id < right.id ? 1 : -1;
	})[0]!;
};
