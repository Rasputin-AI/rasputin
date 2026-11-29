import type { Attachment } from 'svelte/attachments';
import { forEachPiece, measurePolyline, type Point } from './landing-page-hero-polyline';
import {
	createSignalRenderer,
	INSTANCE_CAPACITY,
	INSTANCE_FLOATS,
	LIGHT_CAPACITY,
} from './landing-page-hero-signal-renderer';
import {
	METRICS_BASE_AVERAGES,
	type MetricsAverages,
	type MetricsStageId,
} from './landing-page-main-features';
import { planMetricsPath } from './landing-page-runtime-metrics-path';

const FRAME_MS = 1000 / 30;
const MAX_STEP_SECONDS = 0.1;
const MAX_SCALE = 2;
const MAX_DRAWING_PIXELS = 1_600_000;
const TRAIL = 48;
const TRAVEL = 0.8;
// New requests arrive often, but each leg crosses the path slowly so they read as separate pulses.
const SPAWN_EVERY = 1.15;
// Starts the scene with a request already inside reserveStock(), matching the static frame.
const FIRST_SPAWN = -1;
const LIGHT_IN = 0.12;
const LIGHT_OUT = 0.3;
const LIGHT_PEAK = 0.62;
const STATIC_LIGHT = 0.45;
const LIGHT_RADIUS = 58;
const WINDOW = 5;
const QUIET_OFFSTAGE = { left: -1e6, top: -1e6, right: -1e6, bottom: -1e6 };

// Real calls take 42/810/95 ms; these holds keep that ratio readable on screen.
const DWELL: Record<MetricsStageId, number> = {
	priceCart: 0.08,
	reserveStock: 1.3,
	chargePayment: 0.16,
};

const JITTER: Record<MetricsStageId, readonly number[]> = {
	priceCart: [-2, 1, 3, -1, 2, -3, 0, 1],
	reserveStock: [14, -22, 9, -16, 21, -11, 7, -19],
	chargePayment: [3, -4, 2, -5, 4, -2, 1, -3],
};

type Phase =
	| { kind: 'travel'; segment: number; duration: number }
	| { kind: 'dwell'; stage: MetricsStageId; duration: number };

const PHASES: Phase[] = [
	{ kind: 'travel', segment: 0, duration: TRAVEL },
	{ kind: 'dwell', stage: 'priceCart', duration: DWELL.priceCart },
	{ kind: 'travel', segment: 1, duration: TRAVEL },
	{ kind: 'dwell', stage: 'reserveStock', duration: DWELL.reserveStock },
	{ kind: 'travel', segment: 2, duration: TRAVEL },
	{ kind: 'dwell', stage: 'chargePayment', duration: DWELL.chargePayment },
	{ kind: 'travel', segment: 3, duration: TRAVEL },
];

const REQUEST_DURATION = PHASES.reduce((sum, phase) => sum + phase.duration, 0);

type Renderer = NonNullable<ReturnType<typeof createSignalRenderer>>;
type Request = { born: number; index: number; reported: number };

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const phaseAt = (elapsed: number) => {
	let start = 0;
	for (const phase of PHASES) {
		if (elapsed < start + phase.duration) return { phase, local: elapsed - start };
		start += phase.duration;
	}
};

const reserveLight = (phase: Phase, local: number) => {
	if (phase.kind === 'dwell' && phase.stage === 'reserveStock') {
		return Math.min(1, local / LIGHT_IN);
	}
	if (phase.kind === 'travel' && phase.segment === 2) return Math.max(0, 1 - local / LIGHT_OUT);
	return 0;
};

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

const createAverages = (emit: (next: MetricsAverages) => void) => {
	const samples: Record<MetricsStageId, number[]> = {
		priceCart: [METRICS_BASE_AVERAGES.priceCart],
		reserveStock: [METRICS_BASE_AVERAGES.reserveStock],
		chargePayment: [METRICS_BASE_AVERAGES.chargePayment],
	};
	return (stage: MetricsStageId, index: number) => {
		samples[stage].push(METRICS_BASE_AVERAGES[stage] + JITTER[stage][index % JITTER[stage].length]);
		if (samples[stage].length > WINDOW) samples[stage].shift();
		emit({
			priceCart: Math.round(mean(samples.priceCart)),
			reserveStock: Math.round(mean(samples.reserveStock)),
			chargePayment: Math.round(mean(samples.chargePayment)),
		});
	};
};

type MetricsMotionListeners = {
	onAverages: (next: MetricsAverages) => void;
	onReserveBusy: (busy: boolean) => void;
};

export const attachMetricsPathMotion = ({
	onAverages,
	onReserveBusy,
}: MetricsMotionListeners): Attachment<HTMLCanvasElement> => {
	return (canvas) => {
		let stopped = false;
		const record = createAverages((next) => {
			if (!stopped) onAverages(next);
		});
		let busy = true;
		const setBusy = (next: boolean) => {
			if (busy === next || stopped) return;
			busy = next;
			onReserveBusy(next);
		};

		const gl = canvas.getContext('webgl2', {
			alpha: true,
			antialias: false,
			depth: false,
			stencil: false,
			premultipliedAlpha: true,
			powerPreference: 'low-power',
		});
		const reducedMotion = prefersReducedMotion();
		let renderer = gl ? createSignalRenderer(gl) : undefined;
		if (!gl || !renderer) {
			return () => {
				stopped = true;
			};
		}

		const instances = new Float32Array(INSTANCE_CAPACITY * INSTANCE_FLOATS);
		const lights = new Float32Array(LIGHT_CAPACITY * 4);
		const requests: Request[] = [];
		let time = 0;
		let nextSpawn = FIRST_SPAWN;
		let nextIndex = 0;
		let frame = 0;
		let previousTime: number | undefined;
		let lastPaint = -Infinity;
		let playing = false;
		let started = false;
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
			current.configure(width, height, QUIET_OFFSTAGE, { x: width / 2, y: height / 2 });
			return true;
		};

		const writePulse = (count: number, points: Point[], elapsed: number, bright: boolean) => {
			const line = measurePolyline(points);
			if (line.length < 1) return count;
			const head = elapsed * (line.length / TRAVEL);
			const tail = head - TRAIL;
			const front = Math.min(head, line.length);
			const peak = bright ? 1 : 0.7;
			const alphaAt = (distance: number) => peak * ((distance - tail) / TRAIL) ** 1.6;
			forEachPiece(line, tail, front, (start, end, fromDistance, toDistance) => {
				if (count >= INSTANCE_CAPACITY) return;
				instances.set(
					[
						start.x,
						start.y,
						end.x,
						end.y,
						alphaAt(fromDistance),
						alphaAt(toDistance),
						bright ? 1.7 : 1.4,
						toDistance >= front - 0.01 ? 1 : 0,
					],
					count * INSTANCE_FLOATS,
				);
				count += 1;
			});
			return count;
		};

		const draw = (current: Renderer) => {
			const path = planMetricsPath(canvas.clientWidth, canvas.clientHeight);
			let count = 0;
			let lit = reducedMotion ? STATIC_LIGHT / LIGHT_PEAK : 0;
			let holding = reducedMotion;

			for (const request of requests) {
				const at = phaseAt(time - request.born);
				if (!at) continue;
				lit = Math.max(lit, reserveLight(at.phase, at.local));
				if (at.phase.kind === 'dwell') {
					if (at.phase.stage === 'reserveStock') holding = true;
					continue;
				}
				count = writePulse(
					count,
					path.segments[at.phase.segment],
					at.local,
					at.phase.segment === 1,
				);
			}

			const reserve = path.points.reserveStock;
			lights.set([reserve.x, reserve.y, LIGHT_RADIUS, LIGHT_PEAK * lit], 0);
			current.draw(instances, count, lights, lit > 0 ? 1 : 0);
			canvas.style.visibility = 'visible';
			setBusy(holding);
		};

		const advance = (dt: number) => {
			time += dt;
			while (nextSpawn <= time) {
				requests.push({ born: nextSpawn, index: nextIndex, reported: 0 });
				nextIndex += 1;
				nextSpawn += SPAWN_EVERY;
			}
			for (let index = requests.length - 1; index >= 0; index--) {
				const request = requests[index];
				const elapsed = time - request.born;
				let end = 0;
				let dwellIndex = 0;
				for (const phase of PHASES) {
					end += phase.duration;
					if (phase.kind !== 'dwell') continue;
					if (elapsed >= end && request.reported <= dwellIndex) {
						record(phase.stage, request.index);
						request.reported = dwellIndex + 1;
					}
					dwellIndex += 1;
				}
				if (elapsed >= REQUEST_DURATION) requests.splice(index, 1);
			}
		};

		const canDraw = () =>
			!stopped && !document.hidden && renderer !== undefined && started && (playing || dirty);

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
				if (playing) advance(Math.min(dt, MAX_STEP_SECONDS));
				draw(renderer);
				lastPaint = now;
			}
			queueFrame();
		}

		const invalidate = () => {
			dirty = true;
			previousTime = undefined;
			queueFrame();
		};

		const setPlaying = (next: boolean) => {
			if (playing === next) return;
			playing = next;
			previousTime = undefined;
			if (playing) queueFrame();
		};

		const start = () => {
			if (started || stopped) return;
			started = true;
			if (!reducedMotion) {
				playing = true;
				advance(0);
			}
			invalidate();
		};

		const loseContext = (event: Event) => {
			event.preventDefault();
			renderer = undefined;
			canvas.style.visibility = 'hidden';
			playing = false;
			setBusy(true);
		};

		const restoreContext = () => {
			renderer = createSignalRenderer(gl);
			invalidate();
		};

		const stage = canvas.parentElement ?? canvas;
		let intersection: IntersectionObserver | undefined;
		if (reducedMotion || typeof IntersectionObserver === 'undefined') {
			start();
		} else {
			intersection = new IntersectionObserver((entries) => {
				const visible = entries.some((entry) => entry.isIntersecting);
				if (!started) {
					if (visible) start();
					return;
				}
				setPlaying(visible);
			});
			intersection.observe(stage);
		}

		const dimensions = new ResizeObserver(invalidate);
		dimensions.observe(canvas);
		const theme = new MutationObserver(invalidate);
		theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
		document.addEventListener('visibilitychange', invalidate);
		canvas.addEventListener('webglcontextlost', loseContext);
		canvas.addEventListener('webglcontextrestored', restoreContext);

		return () => {
			stopped = true;
			playing = false;
			cancelAnimationFrame(frame);
			canvas.style.visibility = 'hidden';
			intersection?.disconnect();
			dimensions.disconnect();
			theme.disconnect();
			document.removeEventListener('visibilitychange', invalidate);
			canvas.removeEventListener('webglcontextlost', loseContext);
			canvas.removeEventListener('webglcontextrestored', restoreContext);
			renderer?.dispose();
		};
	};
};
