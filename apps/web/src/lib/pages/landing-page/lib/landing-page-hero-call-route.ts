import { type Point, roundCorners } from './landing-page-hero-polyline';
import type { SampleRun } from './landing-page-hero-sample-runs';
import type { Rect } from './landing-page-hero-stage-layout';

const NODE_CLEARANCE = 14;
const LANE_GAP = 16;
const CORNER_RADIUS = 12;

const crossesRect = (a: Point, b: Point, rect: Rect) =>
	Math.max(a.x, b.x) > rect.left &&
	Math.min(a.x, b.x) < rect.right &&
	Math.max(a.y, b.y) > rect.top &&
	Math.min(a.y, b.y) < rect.bottom;

const passesNear = (a: Point, b: Point, point: Point) => {
	const spanX = b.x - a.x;
	const spanY = b.y - a.y;
	const lengthSquared = spanX * spanX + spanY * spanY;
	const t =
		lengthSquared === 0
			? 0
			: Math.max(
					0,
					Math.min(1, ((point.x - a.x) * spanX + (point.y - a.y) * spanY) / lengthSquared),
				);
	return Math.hypot(a.x + spanX * t - point.x, a.y + spanY * t - point.y) < NODE_CLEARANCE;
};

// Calls run along grid lines, around the copy and past other functions rather than through them.
export const routeCall = (from: Point, to: Point, obstacles: Point[], quiet?: Rect) => {
	const candidates: Point[][] = [];
	if (Math.abs(from.x - to.x) < 1 || Math.abs(from.y - to.y) < 1) {
		candidates.push([from, to]);
	}
	candidates.push([from, { x: to.x, y: from.y }, to], [from, { x: from.x, y: to.y }, to]);
	if (quiet) {
		const lane = quiet.bottom + LANE_GAP;
		candidates.push([from, { x: from.x, y: lane }, { x: to.x, y: lane }, to]);
	}
	const clear = candidates.find((points) =>
		points.every((point, index) => {
			if (index === 0) return true;
			const start = points[index - 1];
			if (quiet && crossesRect(start, point, quiet)) return false;
			return obstacles.every((obstacle) => !passesNear(start, point, obstacle));
		}),
	);
	return roundCorners(clear ?? candidates[candidates.length - 1], CORNER_RADIUS);
};

export const describeCallPaths = (
	run: SampleRun,
	index: number,
	positions: Point[],
	quiet?: Rect,
) =>
	run.calls
		.filter((call) => call.from === index || call.to === index)
		.map((call) => {
			const obstacles = positions.filter((_, other) => other !== call.from && other !== call.to);
			return routeCall(positions[call.from], positions[call.to], obstacles, quiet)
				.map((point, at) => `${at === 0 ? 'M' : 'L'}${point.x} ${point.y}`)
				.join('');
		});
