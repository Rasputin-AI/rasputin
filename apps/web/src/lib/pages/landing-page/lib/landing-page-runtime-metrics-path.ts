import { type Point, roundCorners } from './landing-page-hero-polyline';
import type { MetricsStageId } from './landing-page-main-features';

// Matches the 32px CSS grid in the feature stage, which is centered on the stage.
const CELL = 32;
const WIDE_MIN_WIDTH = 500;
const CORNER_RADIUS = 10;

type GridPoint = readonly [column: number, row: number];
type Stop = 'entry' | MetricsStageId | 'exit';
type Plan = Record<Stop, GridPoint> & { turns: readonly (readonly GridPoint[])[] };

const STOPS: Stop[] = ['entry', 'priceCart', 'reserveStock', 'chargePayment', 'exit'];

const WIDE: Plan = {
	entry: [-7, -1],
	priceCart: [-4, -1],
	reserveStock: [0, 2],
	chargePayment: [5, 0],
	exit: [8, 0],
	turns: [[], [[0, -1]], [[5, 2]], []],
};

const NARROW: Plan = {
	entry: [-4, -1],
	priceCart: [-1, -1],
	reserveStock: [1, 2],
	chargePayment: [3, 0],
	exit: [5, 0],
	turns: [[], [[1, -1]], [[3, 2]], []],
};

export type MetricsPath = {
	points: Record<Stop, Point>;
	segments: Point[][];
};

export const planMetricsPath = (width: number, height: number): MetricsPath => {
	const plan = width >= WIDE_MIN_WIDTH ? WIDE : NARROW;
	const toPoint = ([column, row]: GridPoint): Point => ({
		x: width / 2 - CELL / 2 + column * CELL,
		y: height / 2 - CELL / 2 + row * CELL,
	});
	const points = {
		entry: toPoint(plan.entry),
		priceCart: toPoint(plan.priceCart),
		reserveStock: toPoint(plan.reserveStock),
		chargePayment: toPoint(plan.chargePayment),
		exit: toPoint(plan.exit),
	};
	const segments = plan.turns.map((turns, index) =>
		roundCorners(
			[points[STOPS[index]], ...turns.map(toPoint), points[STOPS[index + 1]]],
			CORNER_RADIUS,
		),
	);
	return { points, segments };
};

// Grid cells around reserveStock(), as pixel offsets from its node and tint strength in percent.
export const RESERVE_CELLS = [
	{ column: -1, row: -1, strength: 7 },
	{ column: 0, row: -1, strength: 11 },
	{ column: -1, row: 0, strength: 12 },
	{ column: 0, row: 0, strength: 8 },
].map(({ column, row, strength }) => ({
	left: column * CELL + 1,
	top: row * CELL + 1,
	size: CELL - 1,
	strength,
}));
