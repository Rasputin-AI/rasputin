const STORAGE_KEY = 'replay-side-panel-width-px';

const DEFAULT_REPLAY_SIDE_WIDTH_PX = 400;

const MIN_WIDTH_PX = 288;
const MAX_RATIO = 0.7;

export const loadReplaySidePanelWidth = (): number => {
	if (typeof localStorage === 'undefined') return DEFAULT_REPLAY_SIDE_WIDTH_PX;
	try {
		const parsed = Number(localStorage.getItem(STORAGE_KEY));
		if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_REPLAY_SIDE_WIDTH_PX;
		return parsed;
	} catch {
		return DEFAULT_REPLAY_SIDE_WIDTH_PX;
	}
};

export const saveReplaySidePanelWidth = (widthPx: number): void => {
	try {
		localStorage.setItem(STORAGE_KEY, String(Math.round(widthPx)));
	} catch {
		// localStorage unavailable
	}
};

export const clampReplaySidePanelWidth = (widthPx: number, containerWidth: number): number => {
	if (containerWidth <= 0) return widthPx;
	const max = Math.max(MIN_WIDTH_PX, Math.floor(containerWidth * MAX_RATIO));
	const min = Math.min(MIN_WIDTH_PX, max);
	return Math.min(max, Math.max(min, widthPx));
};

export const startReplaySidePanelResize = (input: {
	event: PointerEvent;
	container: HTMLElement;
	currentWidth: number;
	onMove: (widthPx: number) => void;
	onCommit: (widthPx: number) => void;
}): void => {
	input.event.preventDefault();
	const handle = input.event.currentTarget;
	if (handle instanceof HTMLElement) handle.setPointerCapture(input.event.pointerId);

	const startX = input.event.clientX;
	const startWidth = input.currentWidth;
	const previousSelect = document.body.style.userSelect;
	document.body.style.userSelect = 'none';

	const widthAt = (clientX: number) =>
		clampReplaySidePanelWidth(startWidth + (startX - clientX), input.container.clientWidth);

	const onMove = (event: PointerEvent) => {
		input.onMove(widthAt(event.clientX));
	};
	const onUp = (event: PointerEvent) => {
		window.removeEventListener('pointermove', onMove);
		window.removeEventListener('pointerup', onUp);
		document.body.style.userSelect = previousSelect;
		input.onCommit(widthAt(event.clientX));
	};

	window.addEventListener('pointermove', onMove);
	window.addEventListener('pointerup', onUp);
};
