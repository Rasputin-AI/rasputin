import type { Point } from './landing-page-hero-polyline';

const CELL = 32;
const PAD = 28;
const PERCH = 56;

export type GridCell = { col: number; row: number };

export type GridLayout = {
	width: number;
	height: number;
	originX: number;
	originY: number;
	cellX: number;
	cellY: number;
};

export type HuntBug = {
	id: number;
	x: number;
	y: number;
	opacity: number;
};

export type HuntShard = {
	id: number;
	x: number;
	y: number;
	size: number;
	opacity: number;
};

const parsePx = (value: string, fallback: number) => {
	const parsed = Number.parseFloat(value);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseSize = (value: string) => {
	const parts = value.trim().split(/\s+/);
	const cellX = parsePx(parts[0] ?? '', CELL);
	return { cellX, cellY: parsePx(parts[1] ?? parts[0] ?? '', cellX) };
};

// `background-position: center` places a tile so its center matches the element center,
// which puts each 1px grid line at the tile origin: (size - cell) / 2 + n * cell.
const parseOrigin = (value: string, size: number, cell: number) => {
	const trimmed = value.trim();
	if (trimmed === 'center' || trimmed === '') return (size - cell) / 2;
	if (trimmed.endsWith('%')) return (size - cell) * (Number.parseFloat(trimmed) / 100);
	const parsed = Number.parseFloat(trimmed);
	return Number.isFinite(parsed) ? parsed : (size - cell) / 2;
};

export const layoutFromBox = (width: number, height: number): GridLayout => ({
	width,
	height,
	originX: (width - CELL) / 2,
	originY: (height - CELL) / 2,
	cellX: CELL,
	cellY: CELL,
});

export const readGridLayout = (grid: Element): GridLayout => {
	const width = grid.clientWidth;
	const height = grid.clientHeight;
	const style = getComputedStyle(grid);
	const { cellX, cellY } = parseSize(style.backgroundSize);

	return {
		width,
		height,
		originX: parseOrigin(style.backgroundPositionX, width, cellX),
		originY: parseOrigin(style.backgroundPositionY, height, cellY),
		cellX,
		cellY,
	};
};

export const intersection = (cell: GridCell, grid: GridLayout): Point => ({
	x: grid.originX + cell.col * grid.cellX,
	y: grid.originY + cell.row * grid.cellY,
});

export const gridRange = (grid: GridLayout) => ({
	colMin: Math.ceil((PAD - grid.originX) / grid.cellX),
	colMax: Math.floor((grid.width - PAD - grid.originX) / grid.cellX),
	rowMin: Math.ceil((PAD - grid.originY) / grid.cellY),
	rowMax: Math.floor((grid.height - PAD - grid.originY) / grid.cellY),
});

export const perchBeside = (target: Point, width: number): Point => {
	const right = target.x + PERCH;
	return right < width - PAD ? { x: right, y: target.y } : { x: target.x - PERCH, y: target.y };
};

export const settledHunt = (width: number, height: number) => {
	const grid = layoutFromBox(width, height);
	const range = gridRange(grid);

	const cells: GridCell[] = [
		{ col: Math.max(range.colMin, -4), row: Math.max(range.rowMin, -2) },
		{ col: Math.min(range.colMax, 3), row: Math.min(range.rowMax, 1) },
		{ col: Math.max(range.colMin, -2), row: Math.min(range.rowMax, 3) },
	];

	const bugs: HuntBug[] = cells.map((cell, id) => ({
		id,
		...intersection(cell, grid),
		opacity: id === 0 ? 1 : 0.72,
	}));

	const first = bugs[0];

	return {
		mascot: first ? perchBeside(first, grid.width) : { x: grid.width / 2, y: grid.height / 2 },
		bugs,
		shards: [] as HuntShard[],
	};
};
