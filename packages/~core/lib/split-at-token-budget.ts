export const TOKEN_BUDGET_HEADROOM = 0.1;

const JSON_CHARS_PER_TOKEN = 3;

export type TokenBudget<T> = {
	maxTokens: number;
	payload?: (items: readonly T[]) => unknown;
	headroom?: number;
};

const jsonText = (value: unknown): string => {
	const json = JSON.stringify(value);
	return json === undefined ? '' : json;
};

export const estimateJsonTokens = (value: unknown): number => {
	return Math.ceil(jsonText(value).length / JSON_CHARS_PER_TOKEN);
};

const budgetsOf = <T>(budget: TokenBudget<T> | TokenBudget<T>[]): TokenBudget<T>[] =>
	Array.isArray(budget) ? budget : [budget];

const prefixFits = <T>(items: readonly T[], count: number, budgets: TokenBudget<T>[]): boolean => {
	const taken = items.slice(0, count);
	return budgets.every((budget) => {
		const headroom = budget.headroom ?? TOKEN_BUDGET_HEADROOM;
		const limit = Math.floor(budget.maxTokens * (1 - headroom));
		const payload = budget.payload === undefined ? taken : budget.payload(taken);
		return estimateJsonTokens(payload) <= limit;
	});
};

export const splitAtTokenBudget = <T>(
	items: readonly T[],
	budget: TokenBudget<T> | TokenBudget<T>[],
): { kept: T[]; rest: T[] } => {
	const first = items[0];
	if (first === undefined) return { kept: [], rest: [] };

	const budgets = budgetsOf(budget);
	if (!prefixFits(items, 1, budgets)) {
		return { kept: [first], rest: items.slice(1) };
	}

	let low = 1;
	let high = items.length;
	while (low < high) {
		const mid = Math.floor((low + high + 1) / 2);
		if (prefixFits(items, mid, budgets)) low = mid;
		else high = mid - 1;
	}

	return { kept: items.slice(0, low), rest: items.slice(low) };
};

export const packByTokenBudget = <T>(
	items: readonly T[],
	budget: TokenBudget<T> | TokenBudget<T>[],
): T[][] => {
	const batches: T[][] = [];
	let remaining: readonly T[] = items;
	while (remaining.length > 0) {
		const { kept, rest } = splitAtTokenBudget(remaining, budget);
		batches.push(kept);
		remaining = rest;
	}
	return batches;
};
