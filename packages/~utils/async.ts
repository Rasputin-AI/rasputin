export async function runWithConcurrency<T, R>(
	items: T[],
	concurrency: number,
	worker: (item: T) => Promise<R>,
): Promise<R[]> {
	if (items.length === 0) {
		return [];
	}

	const results: R[] = new Array(items.length);
	let nextIndex = 0;

	async function runWorker(): Promise<void> {
		while (nextIndex < items.length) {
			const currentIndex = nextIndex;
			nextIndex += 1;
			const item = items[currentIndex];
			if (item === undefined) continue;
			results[currentIndex] = await worker(item);
		}
	}

	await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker()));

	return results;
}

export const sleep = async (seconds: number) =>
	new Promise((resolve) => setTimeout(resolve, seconds * 1000));

export const debounce = (fn: () => void, delayInSeconds: number) => {
	let timeout: ReturnType<typeof setTimeout> | undefined;
	return () => {
		clearTimeout(timeout);
		timeout = setTimeout(fn, delayInSeconds * 1000);
	};
};
