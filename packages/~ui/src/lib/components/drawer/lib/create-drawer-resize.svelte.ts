type ResizeOptions = {
	panel: HTMLElement | undefined;
	side: 'left' | 'right';
	inline: boolean;
	enabled: boolean;
	minWidth: number;
	maxWidth?: number;
};

export const createDrawerResize = (getOptions: () => ResizeOptions) => {
	let width = $state<number>();
	let drag = $state.raw<{ id: number; x: number; width: number } | null>(null);

	const bounds = () => {
		const { panel, inline, minWidth, maxWidth } = getOptions();
		const viewport = typeof window === 'undefined' ? minWidth : window.innerWidth;
		const available = inline
			? (panel?.parentElement?.parentElement?.clientWidth ?? viewport)
			: viewport;
		const max = Math.min(available, viewport, maxWidth ?? Infinity);
		return { min: Math.min(minWidth, max), max };
	};

	const setWidth = (value: number) => {
		const { min, max } = bounds();
		width = Math.round(Math.max(min, Math.min(max, value)));
	};

	const currentWidth = () => width ?? getOptions().panel?.getBoundingClientRect().width;
	const direction = () => (getOptions().side === 'right' ? -1 : 1);
	const stop = () => (drag = null);

	const start = (event: PointerEvent) => {
		const measuredWidth = getOptions().panel?.getBoundingClientRect().width;
		if (!getOptions().enabled || drag || event.button !== 0 || measuredWidth === undefined) return;
		event.preventDefault();

		const handle = event.currentTarget as HTMLElement;

		handle.focus();
		handle.setPointerCapture(event.pointerId);

		// Measure the rendered panel so responsive width classes remain the default until resizing.
		drag = { id: event.pointerId, x: event.clientX, width: measuredWidth };
	};

	const move = (event: PointerEvent) => {
		if (drag?.id === event.pointerId) setWidth(drag.width + direction() * (event.clientX - drag.x));
	};

	const end = (event: PointerEvent) => {
		if (drag?.id === event.pointerId) stop();
	};

	const keydown = (event: KeyboardEvent) => {
		const measuredWidth = currentWidth();
		if (!getOptions().enabled || measuredWidth === undefined) return;

		const { min, max } = bounds();
		const step = event.shiftKey ? 40 : 20;

		const widths: Partial<Record<string, number>> = {
			ArrowLeft: measuredWidth - direction() * step,
			ArrowRight: measuredWidth + direction() * step,
			Home: min,
			End: max,
		};

		const next = widths[event.key];
		if (next === undefined) return;

		event.preventDefault();
		setWidth(next);
	};

	$effect(() => {
		if (!getOptions().enabled) stop();
	});

	$effect(() => {
		if (!drag) return;

		const { cursor, userSelect } = document.body.style;

		document.body.style.cursor = 'ew-resize';
		document.body.style.userSelect = 'none';

		return () => {
			Object.assign(document.body.style, { cursor, userSelect });
		};
	});

	return {
		get width() {
			return width;
		},
		get dragging() {
			return drag !== null;
		},
		get currentWidth() {
			return currentWidth();
		},
		get minimum() {
			return bounds().min;
		},
		get maximum() {
			return bounds().max;
		},
		start,
		move,
		end,
		keydown,
	};
};
