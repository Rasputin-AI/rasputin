const TYPE_MS = 55;
const DELETE_MS = 32;
const HOLD_MS = 1800;
const GAP_MS = 400;
const REDUCED_HOLD_MS = 2500;

function prefersReducedMotion(): boolean {
	return (
		typeof window !== 'undefined' &&
		Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
	);
}

/** Starts a looping type/delete placeholder animation. Returns cleanup that clears timers. */
export function createTypingPlaceholder(
	texts: string[],
	onFrame: (text: string) => void,
): () => void {
	if (texts.length === 0) {
		onFrame('');
		return () => {};
	}

	let cancelled = false;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let index = 0;
	let charIndex = 0;
	let deleting = false;

	const clear = () => {
		if (timer !== undefined) {
			clearTimeout(timer);
			timer = undefined;
		}
	};

	const schedule = (fn: () => void, ms: number) => {
		clear();
		timer = setTimeout(fn, ms);
	};

	const stop = () => {
		cancelled = true;
		clear();
	};

	if (prefersReducedMotion()) {
		const cycle = () => {
			if (cancelled) return;
			onFrame(texts[index] ?? '');
			index = (index + 1) % texts.length;
			schedule(cycle, REDUCED_HOLD_MS);
		};
		cycle();
		return stop;
	}

	const tick = () => {
		if (cancelled) return;
		const current = texts[index] ?? '';

		if (!deleting) {
			charIndex = Math.min(charIndex + 1, current.length);
			onFrame(current.slice(0, charIndex));
			if (charIndex === current.length) {
				schedule(() => {
					deleting = true;
					tick();
				}, HOLD_MS);
				return;
			}
			schedule(tick, TYPE_MS);
			return;
		}

		charIndex = Math.max(charIndex - 1, 0);
		onFrame(current.slice(0, charIndex));
		if (charIndex === 0) {
			deleting = false;
			index = (index + 1) % texts.length;
			schedule(tick, GAP_MS);
			return;
		}
		schedule(tick, DELETE_MS);
	};

	tick();
	return stop;
}
