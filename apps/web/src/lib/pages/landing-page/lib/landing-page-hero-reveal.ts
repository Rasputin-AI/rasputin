import type { Point } from './landing-page-hero-polyline';
import { GRID, type HeroFrame, type Rect, readHeroFrame } from './landing-page-hero-stage-layout';

const RING_MS = 38;
export const CELL_PULSE_MS = 160;

type Cell = { col: number; row: number };

const chebyshev = (a: Cell, b: Cell) => Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));

const pulseOrigin = (frame: HeroFrame): Cell => ({
	col: 0,
	row: Math.floor(frame.height / 2 / GRID),
});

const colRange = (frame: HeroFrame) => ({
	min: Math.ceil((-frame.width / 2 - GRID / 2) / GRID),
	max: Math.floor((frame.width / 2 + GRID / 2 - 1) / GRID),
});

const lastRow = (frame: HeroFrame) => Math.max(0, Math.floor(frame.height / GRID) - 1);

const delayOf = (cell: Cell, origin: Cell) => chebyshev(cell, origin) * RING_MS;

export const waveDuration = (frame: HeroFrame) => {
	const origin = pulseOrigin(frame);
	const cols = colRange(frame);
	const reach = Math.max(
		origin.col - cols.min,
		cols.max - origin.col,
		origin.row,
		lastRow(frame) - origin.row,
		1,
	);
	return reach * RING_MS + CELL_PULSE_MS;
};

export const pulseCells = (frame: HeroFrame) => {
	const origin = pulseOrigin(frame);
	const cols = colRange(frame);
	const rows = lastRow(frame);
	const cells: { x: number; y: number; delay: number }[] = [];
	for (let col = cols.min; col <= cols.max; col++) {
		for (let row = 0; row <= rows; row++) {
			cells.push({
				x: col * GRID - GRID / 2,
				y: row * GRID,
				delay: delayOf({ col, row }, origin),
			});
		}
	}
	return cells;
};

export const rectDelay = (rect: Rect, frame: HeroFrame) => {
	const origin = pulseOrigin(frame);
	const minCol = Math.floor((rect.left + GRID / 2) / GRID);
	const maxCol = Math.floor((rect.right - 1 + GRID / 2) / GRID);
	const minRow = Math.floor((frame.copyTop + rect.top) / GRID);
	const maxRow = Math.floor((frame.copyTop + rect.bottom - 1) / GRID);
	let delay = Number.POSITIVE_INFINITY;
	for (let col = minCol; col <= maxCol; col++) {
		for (let row = minRow; row <= maxRow; row++) {
			delay = Math.min(delay, delayOf({ col, row: Math.max(0, row) }, origin));
		}
	}
	return Number.isFinite(delay) ? delay : 0;
};

export const revealDelays = (nodes: Point[], frame: HeroFrame) => {
	const origin = pulseOrigin(frame);
	return nodes.map((node) => {
		const col = Math.round(node.x / GRID);
		const y = frame.copyTop + node.y;
		const below = Math.floor(y / GRID);
		const above = y % GRID === 0 ? below - 1 : below;
		return Math.min(
			delayOf({ col, row: below }, origin),
			delayOf({ col, row: Math.max(0, above) }, origin),
		);
	});
};

export const watchHeroFrame = (copy: HTMLElement, onframe: (frame: HeroFrame) => void) => {
	const hero = copy.closest('section');
	if (!hero) return;
	const update = () => onframe(readHeroFrame(hero, copy));
	const observer = new ResizeObserver(update);
	observer.observe(hero);
	observer.observe(copy);
	const switcher = hero.querySelector('[data-hero-switcher]');
	if (switcher) observer.observe(switcher);
	update();
	return () => observer.disconnect();
};

export const shouldDismissCard = (event: Event, hero: Element | null) => {
	if (event instanceof KeyboardEvent) return event.key === 'Escape';
	if (!(event instanceof PointerEvent) || event.button !== 0) return false;
	if (!(event.target instanceof Element) || !hero?.contains(event.target)) return false;
	return !event.target.closest('[data-function], [data-hero-card], [data-hero-switcher], a');
};
