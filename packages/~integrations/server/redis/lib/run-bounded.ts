export const runBounded = async <T>(
	work: () => Promise<T>,
	timeoutMs: number,
): Promise<T | undefined> => {
	let timer: ReturnType<typeof setTimeout> | undefined;

	const pending = work().then(
		(value) => ({ ok: true as const, value }),
		() => ({ ok: false as const }),
	);

	const timeout = new Promise<{ ok: false }>((resolve) => {
		timer = setTimeout(() => resolve({ ok: false }), timeoutMs);
	});

	try {
		const result = await Promise.race([pending, timeout]);
		if (!result.ok) return undefined;

		return result.value;
	} finally {
		if (timer) clearTimeout(timer);
	}
};
