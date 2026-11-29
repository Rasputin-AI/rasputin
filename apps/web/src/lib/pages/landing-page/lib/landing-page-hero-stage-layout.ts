import type { Point } from './landing-page-hero-polyline';
import type { SampleRun } from './landing-page-hero-sample-runs';

export type Rect = { left: number; top: number; right: number; bottom: number };

export const GRID = 64;
export const CARD_WIDTH = 248;
export const detailCardHeight = (hasNote: boolean) => (hasNote ? 168 : 100);

const CARD_GAP = 28;
const CARD_MARGIN = 8;
const NODE_CLEARANCE = 20;
const NODE_GAP = 96;
const COPY_PAD = 28;
const SWITCHER_PAD = 16;
const EDGE = 40;
const SPIRAL = 18;

const OPEN_RIGHT = '-14px';
const OPEN_LEFT = 'calc(-100% + 14px)';

const overlaps = (a: Rect, b: Rect, margin: number) =>
	a.left < b.right + margin &&
	a.right > b.left - margin &&
	a.top < b.bottom + margin &&
	a.bottom > b.top - margin;

const inflate = (rect: Rect, pad: number): Rect => ({
	left: rect.left - pad,
	top: rect.top - pad,
	right: rect.right + pad,
	bottom: rect.bottom + pad,
});

const cardAt = (left: number, top: number, height: number): Rect => ({
	left,
	top,
	right: left + CARD_WIDTH,
	bottom: top + height,
});

const snap = (value: number) => Math.round(value / GRID) * GRID;

const containsPoint = (rect: Rect, point: Point, margin: number) =>
	point.x >= rect.left - margin &&
	point.x <= rect.right + margin &&
	point.y >= rect.top - margin &&
	point.y <= rect.bottom + margin;

export type HeroFrame = {
	width: number;
	height: number;
	copyTop: number;
	copy: Rect;
	switcher: Rect;
};

const emptyRect = { left: 0, top: 0, right: 0, bottom: 0 };

// First paint and no-JS use a typical wide hero so nodes already sit on the grid.
export const FALLBACK_WIDE: HeroFrame = {
	width: 1440,
	height: 720,
	copyTop: 128,
	copy: { left: -384, top: -8, right: 384, bottom: 360 },
	switcher: { left: -696, top: -96, right: -480, bottom: -48 },
};

export const compactNodes = (run: SampleRun): Point[] =>
	run.functions.map((fn) => ({ x: fn.compact.x * GRID, y: fn.compact.y * GRID }));

const toStageRect = (box: DOMRect, originX: number, originY: number): Rect => ({
	left: box.left - originX,
	top: box.top - originY,
	right: box.right - originX,
	bottom: box.bottom - originY,
});

export const readHeroFrame = (hero: HTMLElement, copy: HTMLElement): HeroFrame => {
	const box = hero.getBoundingClientRect();
	const copyBox = copy.getBoundingClientRect();
	const originX = box.left + box.width / 2;
	const originY = copyBox.top;
	const switcherEl = hero.querySelector('[data-hero-switcher]');
	const switcherBox =
		switcherEl instanceof HTMLElement ? switcherEl.getBoundingClientRect() : undefined;
	return {
		width: box.width,
		height: box.height,
		copyTop: originY - box.top,
		copy: toStageRect(copyBox, originX, originY),
		switcher: switcherBox ? toStageRect(switcherBox, originX, originY) : emptyRect,
	};
};

const boundsOf = (frame: HeroFrame): Rect => ({
	left: Math.ceil((-frame.width / 2 + EDGE) / GRID) * GRID,
	top: Math.ceil((-frame.copyTop + EDGE) / GRID) * GRID,
	right: Math.floor((frame.width / 2 - EDGE) / GRID) * GRID,
	bottom: Math.floor((Math.floor(frame.height / GRID) * GRID - EDGE - frame.copyTop) / GRID) * GRID,
});

const inside = (bounds: Rect, point: Point) =>
	point.x >= bounds.left &&
	point.x <= bounds.right &&
	point.y >= bounds.top &&
	point.y <= bounds.bottom;

const blocked = (point: Point, reserved: Rect[], others: Point[]) =>
	reserved.some((rect) => containsPoint(rect, point, NODE_CLEARANCE)) ||
	others.some((other) => Math.hypot(other.x - point.x, other.y - point.y) < NODE_GAP);

const resolve = (raw: Point, bounds: Rect, reserved: Rect[], others: Point[]): Point => {
	const start = {
		x: Math.max(bounds.left, Math.min(bounds.right, snap(raw.x))),
		y: Math.max(bounds.top, Math.min(bounds.bottom, snap(raw.y))),
	};
	if (inside(bounds, start) && !blocked(start, reserved, others)) return start;
	for (let radius = 1; radius <= SPIRAL; radius++) {
		for (let dx = -radius; dx <= radius; dx++) {
			for (let dy = -radius; dy <= radius; dy++) {
				if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
				const point = { x: start.x + dx * GRID, y: start.y + dy * GRID };
				if (inside(bounds, point) && !blocked(point, reserved, others)) return point;
			}
		}
	}
	return start;
};

export const placeNodes = (run: SampleRun, frame: HeroFrame): Point[] => {
	const bounds = boundsOf(frame);
	const reserved = [inflate(frame.copy, COPY_PAD), inflate(frame.switcher, SWITCHER_PAD)];
	const placed: Point[] = [];
	for (const fn of run.functions) {
		placed.push(
			resolve(
				{
					x: fn.anchor.u * frame.width - frame.width / 2,
					y: fn.anchor.v * frame.height - frame.copyTop,
				},
				bounds,
				reserved,
				placed,
			),
		);
	}
	return placed;
};

export const placeDetailCard = (
	node: Point,
	others: Point[],
	frame: HeroFrame,
	height: number,
): Point => {
	const bounds = {
		left: -frame.width / 2,
		top: -frame.copyTop + 8,
		right: frame.width / 2,
		bottom: frame.height - frame.copyTop - 8,
	};
	const beside = node.y - 44;
	const below = node.y + CARD_GAP;
	const above = node.y - CARD_GAP - height;
	// Edge nodes open toward the copy; nodes near the middle keep the card on their outer side.
	const openLeft = Math.abs(node.x) > frame.width / 4 ? node.x > 0 : node.x < 0;
	const inwardX = openLeft ? node.x - CARD_GAP - CARD_WIDTH : node.x + CARD_GAP;
	const outwardX = openLeft ? node.x + CARD_GAP : node.x - CARD_GAP - CARD_WIDTH;
	const copy = inflate(frame.copy, CARD_MARGIN);
	const besideCopy =
		node.x < 0
			? Math.max(bounds.left, frame.copy.left - 8 - CARD_WIDTH)
			: Math.min(bounds.right - CARD_WIDTH, frame.copy.right + 8);
	const underCopy = copy.bottom;
	const candidates = [
		cardAt(inwardX, beside, height),
		cardAt(inwardX, Math.max(beside, underCopy), height),
		cardAt(besideCopy, beside, height),
		cardAt(inwardX, below, height),
		cardAt(inwardX, above, height),
		cardAt(node.x - 32, below, height),
		cardAt(node.x + 32 - CARD_WIDTH, below, height),
		cardAt(node.x - 32, Math.max(below, underCopy), height),
		cardAt(node.x + 32 - CARD_WIDTH, Math.max(below, underCopy), height),
		cardAt(node.x - 32, above, height),
		cardAt(node.x + 32 - CARD_WIDTH, above, height),
		cardAt(outwardX, beside, height),
		cardAt(outwardX, below, height),
		cardAt(outwardX, above, height),
	];
	const reserved = [copy, inflate(frame.switcher, CARD_MARGIN)];
	const nodes = others
		.filter((point) => point.x !== node.x || point.y !== node.y)
		.map((point) => ({
			left: point.x,
			top: point.y,
			right: point.x,
			bottom: point.y,
		}));
	const own = { left: node.x, top: node.y, right: node.x, bottom: node.y };
	const fits = (card: Rect) =>
		card.left >= bounds.left &&
		card.right <= bounds.right &&
		card.top >= bounds.top &&
		card.bottom <= bounds.bottom &&
		!overlaps(card, own, 16) &&
		reserved.every((rect) => !overlaps(card, rect, 0)) &&
		nodes.every((rect) => !overlaps(card, rect, NODE_CLEARANCE));
	const card =
		candidates.find(fits) ?? candidates.find((item) => !overlaps(item, copy, 0)) ?? candidates[0];
	return { x: card.left, y: card.top };
};

export const labelShift = (node: Point, card?: Point) => {
	if (card) {
		if (card.x >= node.x) return OPEN_LEFT;
		if (card.x + CARD_WIDTH <= node.x) return OPEN_RIGHT;
	}
	return node.x < 0 ? OPEN_RIGHT : node.x > 0 ? OPEN_LEFT : '-50%';
};

export const quietArea = (frame: HeroFrame): Rect => inflate(frame.copy, COPY_PAD);
