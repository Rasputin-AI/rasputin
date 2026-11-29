import { routeCall } from './landing-page-hero-call-route';
import { forEachPiece, measurePolyline, type Point } from './landing-page-hero-polyline';
import { isFailedFunction, type SampleRun } from './landing-page-hero-sample-runs';
import {
	createSignalRenderer,
	INSTANCE_CAPACITY,
	INSTANCE_FLOATS,
	LIGHT_CAPACITY,
} from './landing-page-hero-signal-renderer';
import type { Rect } from './landing-page-hero-stage-layout';

type Renderer = NonNullable<ReturnType<typeof createSignalRenderer>>;
type SignalScene = {
	run: SampleRun;
	flash: { node: number; key: number } | undefined;
	nodes: Point[];
	quiet?: Rect;
	delays?: number[];
	startedAt?: number;
};
type Signal = {
	call: number;
	startsAt: number;
	reverse: boolean;
	bright: boolean;
	arrived: boolean;
};

const FRAME_MS = 1000 / 30;
const MAX_STEP_SECONDS = 0.1;
const MAX_SCALE = 2;
const MAX_DRAWING_PIXELS = 1_600_000;
const QUIET_PADDING = 8;
const GLIDE_SECONDS = 0.62;
const TRAIL = 72;
const TRAVEL_SECONDS = 0.7;
const MIN_SPEED = 240;
const MAX_SPEED = 620;
const ARRIVAL_SECONDS = 0.9;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

// Measures the text itself rather than the copy column, so wide screens keep more room at the sides.
const measureQuietArea = (copy: HTMLElement, origin: DOMRect): Rect => {
	const range = document.createRange();
	let area = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
	for (const child of copy.children) {
		range.selectNodeContents(child);
		const box = range.getBoundingClientRect();
		if (box.width === 0 && box.height === 0) continue;
		area = {
			left: Math.min(area.left, box.left),
			top: Math.min(area.top, box.top),
			right: Math.max(area.right, box.right),
			bottom: Math.max(area.bottom, box.bottom),
		};
	}
	if (!Number.isFinite(area.left)) area = copy.getBoundingClientRect();
	return {
		left: area.left - origin.left - QUIET_PADDING,
		top: area.top - origin.top - QUIET_PADDING,
		right: area.right - origin.left + QUIET_PADDING,
		bottom: area.bottom - origin.top + QUIET_PADDING,
	};
};

export const animateCallSignals = (
	canvas: HTMLCanvasElement,
	stage: HTMLElement,
	copy: HTMLElement,
	readScene: () => SignalScene,
) => {
	const gl = canvas.getContext('webgl2', {
		alpha: true,
		antialias: false,
		depth: false,
		stencil: false,
		premultipliedAlpha: true,
		powerPreference: 'low-power',
	});
	let renderer = gl ? createSignalRenderer(gl) : undefined;
	if (!gl || !renderer) return;

	const wideLayout = window.matchMedia('(width >= 80rem)');
	const instances = new Float32Array(INSTANCE_CAPACITY * INSTANCE_FLOATS);
	const lights = new Float32Array(LIGHT_CAPACITY * 4);
	const arrivals = new Map<number, number>();
	let signals: Signal[] = [];
	let runId = '';
	let clock = 0;
	let cursor = 0;
	let time = 0;
	let flashKey = 0;
	let frame = 0;
	let previousTime: number | undefined;
	let lastPaint = -Infinity;
	let visible = typeof IntersectionObserver === 'undefined';
	let stopped = false;
	let dirty = true;

	const resize = (current: Renderer) => {
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		if (width === 0 || height === 0) return false;
		const scale = Math.min(
			window.devicePixelRatio || 1,
			MAX_SCALE,
			Math.sqrt(MAX_DRAWING_PIXELS / (width * height)),
		);
		canvas.width = Math.max(1, Math.round(width * scale));
		canvas.height = Math.max(1, Math.round(height * scale));
		gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
		const quiet = measureQuietArea(copy, canvas.getBoundingClientRect());
		current.configure(width, height, quiet, { x: width / 2, y: wideLayout.matches ? 0 : height });
		return true;
	};

	const spawn = (call: number, delay: number, reverse: boolean, bright: boolean) => {
		signals.push({ call, startsAt: time + delay, reverse, bright, arrived: false });
	};

	const advance = (dt: number) => {
		const { run, flash, delays, startedAt } = readScene();
		time += dt;
		if (run.id !== runId) {
			// Wait for the nodes to finish gliding before the new run starts calling between them.
			clock = runId ? -GLIDE_SECONDS : 0;
			runId = run.id;
			cursor = 0;
			signals = [];
			arrivals.clear();
		} else {
			clock += dt;
		}
		const revealed = (index: number) =>
			delays === undefined ||
			startedAt === undefined ||
			performance.now() - startedAt >= delays[index];
		while (cursor < run.beats.length && run.beats[cursor].at <= clock) {
			const beat = run.beats[cursor];
			const edge = run.calls[beat.call];
			if (!revealed(edge.from) || !revealed(edge.to)) {
				clock = Math.min(clock, beat.at);
				break;
			}
			cursor++;
			spawn(beat.call, 0, beat.reverse ?? false, beat.reverse ?? false);
		}
		if (cursor >= run.beats.length && clock >= run.loopSeconds) {
			clock -= run.loopSeconds;
			cursor = 0;
		}
		if (flash && flash.key !== flashKey && revealed(flash.node)) {
			flashKey = flash.key;
			run.calls.forEach((call, index) => {
				if (call.to === flash.node && revealed(call.from)) spawn(index, 0, false, true);
				if (call.from === flash.node && revealed(call.to)) spawn(index, 0.2, false, true);
			});
		}
	};

	const draw = (current: Renderer) => {
		const { run, nodes, quiet, delays, startedAt } = readScene();
		const canvasBox = canvas.getBoundingClientRect();
		const stageBox = stage.getBoundingClientRect();
		const origin = {
			x: stageBox.left + stageBox.width / 2 - canvasBox.left,
			y: stageBox.top - canvasBox.top,
		};
		const routes = run.calls.map((call) => {
			const obstacles = nodes.filter((_, index) => index !== call.from && index !== call.to);
			return routeCall(nodes[call.from], nodes[call.to], obstacles, quiet).map((point) => ({
				x: point.x + origin.x,
				y: point.y + origin.y,
			}));
		});

		let count = 0;
		signals = signals.filter((signal) => {
			const elapsed = time - signal.startsAt;
			if (elapsed < 0) return true;
			const points = routes[signal.call];
			const line = measurePolyline(signal.reverse ? [...points].reverse() : points);
			const head = elapsed * clamp(line.length / TRAVEL_SECONDS, MIN_SPEED, MAX_SPEED);
			if (head >= line.length && !signal.arrived) {
				signal.arrived = true;
				const call = run.calls[signal.call];
				arrivals.set(signal.reverse ? call.from : call.to, time);
			}
			if (head - TRAIL >= line.length) return false;
			const tail = head - TRAIL;
			const front = Math.min(head, line.length);
			const peak = signal.bright ? 1 : 0.72;
			const alphaAt = (distance: number) => peak * ((distance - tail) / TRAIL) ** 1.6;
			forEachPiece(line, tail, front, (start, end, from, to) => {
				if (count >= INSTANCE_CAPACITY) return;
				instances.set(
					[
						start.x,
						start.y,
						end.x,
						end.y,
						alphaAt(from),
						alphaAt(to),
						signal.bright ? 1.75 : 1.5,
						to >= front - 0.01 ? 1 : 0,
					],
					count * INSTANCE_FLOATS,
				);
				count++;
			});
			return true;
		});

		let lightCount = 0;
		const addLight = (node: number, radius: number, intensity: number) => {
			if (lightCount >= LIGHT_CAPACITY || intensity <= 0) return;
			const point = nodes[node];
			lights.set([point.x + origin.x, point.y + origin.y, radius, intensity], lightCount * 4);
			lightCount++;
		};
		run.functions.forEach((_, index) => {
			if (
				delays !== undefined &&
				(startedAt === undefined || performance.now() - startedAt < delays[index])
			) {
				return;
			}
			if (isFailedFunction(run, index)) addLight(index, 60, 0.3 + 0.12 * Math.sin(time * 2.6));
		});
		for (const [node, at] of arrivals) {
			const age = time - at;
			if (age > ARRIVAL_SECONDS) arrivals.delete(node);
			else addLight(node, 44, 0.55 * (1 - age / ARRIVAL_SECONDS));
		}

		current.draw(instances, count, lights, lightCount);
		canvas.style.visibility = 'visible';
	};

	const canDraw = () => visible && !document.hidden && !stopped && renderer !== undefined;

	function queueFrame() {
		if (canDraw() && !frame) frame = requestAnimationFrame(tick);
	}

	function tick(now: number) {
		frame = 0;
		if (!renderer) return;
		if (dirty) {
			if (!resize(renderer)) return;
			dirty = false;
		}
		if (now - lastPaint >= FRAME_MS - 1) {
			const dt = previousTime === undefined ? 0 : (now - previousTime) / 1000;
			previousTime = now;
			advance(Math.min(dt, MAX_STEP_SECONDS));
			draw(renderer);
			lastPaint = now;
		}
		queueFrame();
	}

	const invalidate = () => {
		dirty = true;
		queueFrame();
	};

	const updateVisibility = () => {
		previousTime = undefined;
		if (canDraw()) {
			queueFrame();
		} else {
			cancelAnimationFrame(frame);
			frame = 0;
		}
	};

	const loseContext = (event: Event) => {
		// Without preventDefault the browser never offers the context back.
		event.preventDefault();
		renderer = undefined;
		canvas.style.visibility = 'hidden';
		updateVisibility();
	};

	const restoreContext = () => {
		renderer = createSignalRenderer(gl);
		invalidate();
	};

	const intersection =
		typeof IntersectionObserver === 'undefined'
			? undefined
			: new IntersectionObserver(([entry]) => {
					visible = entry?.isIntersecting ?? false;
					updateVisibility();
				});
	intersection?.observe(canvas);

	const dimensions = new ResizeObserver(invalidate);
	dimensions.observe(canvas);
	dimensions.observe(copy);
	const theme = new MutationObserver(invalidate);
	theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
	document.fonts.ready.then(invalidate);
	document.addEventListener('visibilitychange', updateVisibility);
	canvas.addEventListener('webglcontextlost', loseContext);
	canvas.addEventListener('webglcontextrestored', restoreContext);
	invalidate();

	return () => {
		stopped = true;
		cancelAnimationFrame(frame);
		canvas.style.visibility = 'hidden';
		intersection?.disconnect();
		dimensions.disconnect();
		theme.disconnect();
		document.removeEventListener('visibilitychange', updateVisibility);
		canvas.removeEventListener('webglcontextlost', loseContext);
		canvas.removeEventListener('webglcontextrestored', restoreContext);
		renderer?.dispose();
	};
};
