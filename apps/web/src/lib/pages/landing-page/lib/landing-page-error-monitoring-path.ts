import type { Point } from './landing-page-hero-polyline';

// Matches the 32px CSS grid in the feature stage, which is centered on the stage.
export const ERROR_CELL = 32;
export const SURGE_TRAIL = 4;

type GridPoint = readonly [column: number, row: number];

const SWEEPS: readonly GridPoint[][] = [
	[
		[1, 0],
		[-4, 2],
		[4, -2],
		[-2, -3],
		[3, 3],
	],
	[
		[-1, 1],
		[4, 2],
		[-4, -1],
		[2, -3],
		[-3, 3],
	],
	[
		[2, -1],
		[-3, 1],
		[-1, -3],
		[5, 2],
		[-4, 4],
	],
];

const chebyshev = (a: GridPoint, b: GridPoint) =>
	Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

type ErrorCell = {
	left: number;
	top: number;
	size: number;
	dist: number;
};

type SweepBlip = {
	x: number;
	y: number;
	dist: number;
};

type ErrorScene = {
	origin: Point;
	cells: ErrorCell[];
	arcs: { radius: number; d: string }[];
	sweeps: { blips: SweepBlip[] }[];
	maxDist: number;
};

const LABEL_PAD = 16;
const LABEL_GAP = 16;
const LABEL_WIDTH = 184;
const NODE_RADIUS = 7;

type ErrorLabelBox = {
	left: number;
	top: number;
	width: number;
	from: 'side' | 'below' | 'above';
	align: 'left' | 'right' | 'center';
};

export const placeErrorLabel = (
	x: number,
	y: number,
	width: number,
	height: number,
): ErrorLabelBox => {
	const widthBudget = Math.max(96, width - LABEL_PAD * 2);
	const labelWidth = Math.min(LABEL_WIDTH, widthBudget);
	const rightLeft = x + NODE_RADIUS + LABEL_GAP;
	if (rightLeft + labelWidth <= width - LABEL_PAD) {
		return { left: rightLeft, top: y, width: labelWidth, from: 'side', align: 'left' };
	}

	const leftLeft = x - NODE_RADIUS - LABEL_GAP - labelWidth;
	if (leftLeft >= LABEL_PAD) {
		return { left: leftLeft, top: y, width: labelWidth, from: 'side', align: 'right' };
	}

	const centeredLeft = Math.min(
		Math.max(x - labelWidth / 2, LABEL_PAD),
		Math.max(LABEL_PAD, width - LABEL_PAD - labelWidth),
	);
	const belowTop = y + NODE_RADIUS + LABEL_GAP;
	if (belowTop + 36 <= height - LABEL_PAD) {
		return { left: centeredLeft, top: belowTop, width: labelWidth, from: 'below', align: 'center' };
	}

	return {
		left: centeredLeft,
		top: y - NODE_RADIUS - LABEL_GAP,
		width: labelWidth,
		from: 'above',
		align: 'center',
	};
};

export const surgeStrength = (dist: number, leading: number) => {
	if (leading < 0) return 0;
	const age = leading - dist;
	if (age < 0 || age > SURGE_TRAIL) return 0;
	const t = age / SURGE_TRAIL;
	// Hero surge peaks at 16% of the cell animation, then eases out.
	return t < 0.16 ? t / 0.16 : 1 - (t - 0.16) / 0.84;
};

export const planErrorScene = (width: number, height: number): ErrorScene => {
	const at = ([column, row]: GridPoint): Point => ({
		x: width / 2 - ERROR_CELL / 2 + column * ERROR_CELL,
		y: height / 2 - ERROR_CELL / 2 + row * ERROR_CELL,
	});

	const colMin = Math.ceil((-width / 2 - ERROR_CELL / 2) / ERROR_CELL);
	const colMax = Math.floor((width / 2 + ERROR_CELL / 2 - 1) / ERROR_CELL);
	const rowMin = Math.ceil((-height / 2 - ERROR_CELL / 2) / ERROR_CELL);
	const rowMax = Math.floor((height / 2 + ERROR_CELL / 2 - 1) / ERROR_CELL);
	const originCell: GridPoint = [0, Math.round((height / 2 + ERROR_CELL / 2) / ERROR_CELL)];
	const origin = at(originCell);
	const cells: ErrorCell[] = [];

	let maxDist = 1;
	for (let row = rowMin; row <= rowMax; row++) {
		for (let column = colMin; column <= colMax; column++) {
			const cell: GridPoint = [column, row];
			const point = at(cell);
			if (
				point.x >= width ||
				point.y >= height ||
				point.x + ERROR_CELL <= 0 ||
				point.y + ERROR_CELL <= 0
			) {
				continue;
			}
			const dist = chebyshev(cell, originCell);
			maxDist = Math.max(maxDist, dist);
			cells.push({
				left: point.x,
				top: point.y,
				size: ERROR_CELL,
				dist,
			});
		}
	}

	const toBlip = (cell: GridPoint): SweepBlip => ({
		...at(cell),
		dist: chebyshev(cell, originCell),
	});

	return {
		origin,
		cells,
		arcs: [0.32, 0.55, 0.8].map((scale) => {
			const radius = Math.round((origin.y * scale) / ERROR_CELL) * ERROR_CELL;
			return {
				radius,
				d: `M ${origin.x - radius} ${origin.y} A ${radius} ${radius} 0 0 0 ${origin.x + radius} ${origin.y}`,
			};
		}),
		sweeps: SWEEPS.map((cellsForSweep) => ({ blips: cellsForSweep.map(toBlip) })),
		maxDist,
	};
};
