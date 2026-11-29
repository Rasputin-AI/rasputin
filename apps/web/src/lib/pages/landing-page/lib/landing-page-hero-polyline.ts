export type Point = { x: number; y: number };

type Polyline = { points: Point[]; offsets: number[]; length: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export const measurePolyline = (points: Point[]): Polyline => {
	const offsets = [0];
	for (let index = 1; index < points.length; index++) {
		const previous = points[index - 1];
		const point = points[index];
		const segment = Math.hypot(point.x - previous.x, point.y - previous.y);
		offsets.push(offsets[index - 1] + segment);
	}
	return { points, offsets, length: offsets[offsets.length - 1] };
};

export const roundCorners = (points: Point[], radius: number): Point[] => {
	const rounded = [points[0]];
	for (let index = 1; index < points.length - 1; index++) {
		const previous = points[index - 1];
		const corner = points[index];
		const next = points[index + 1];
		const before = Math.hypot(corner.x - previous.x, corner.y - previous.y);
		const after = Math.hypot(next.x - corner.x, next.y - corner.y);
		const reach = Math.min(radius, before / 2, after / 2);
		if (reach < 0.5) {
			rounded.push(corner);
			continue;
		}
		const start = {
			x: corner.x + ((previous.x - corner.x) / before) * reach,
			y: corner.y + ((previous.y - corner.y) / before) * reach,
		};
		const end = {
			x: corner.x + ((next.x - corner.x) / after) * reach,
			y: corner.y + ((next.y - corner.y) / after) * reach,
		};
		for (let step = 0; step <= 4; step++) {
			const t = step / 4;
			const u = 1 - t;
			rounded.push({
				x: u * u * start.x + 2 * u * t * corner.x + t * t * end.x,
				y: u * u * start.y + 2 * u * t * corner.y + t * t * end.y,
			});
		}
	}
	rounded.push(points[points.length - 1]);
	return rounded;
};

const pointAlong = (line: Polyline, distance: number): Point => {
	const target = clamp(distance, 0, line.length);
	let index = 1;
	while (index < line.points.length - 1 && line.offsets[index] < target) {
		index++;
	}
	const start = line.points[index - 1];
	const end = line.points[index];
	const span = line.offsets[index] - line.offsets[index - 1];
	const t = span > 0 ? (target - line.offsets[index - 1]) / span : 0;
	return {
		x: start.x + (end.x - start.x) * t,
		y: start.y + (end.y - start.y) * t,
	};
};

export const forEachPiece = (
	line: Polyline,
	from: number,
	to: number,
	visit: (start: Point, end: Point, startDistance: number, endDistance: number) => void,
) => {
	let cursor = clamp(from, 0, line.length);
	const stop = clamp(to, 0, line.length);
	if (stop <= cursor) return;
	let start = pointAlong(line, cursor);
	for (let index = 1; index < line.points.length; index++) {
		const corner = line.offsets[index];
		if (corner <= cursor) continue;
		const reach = Math.min(corner, stop);
		const end = reach === corner ? line.points[index] : pointAlong(line, reach);
		visit(start, end, cursor, reach);
		if (reach >= stop) return;
		start = end;
		cursor = reach;
	}
};
