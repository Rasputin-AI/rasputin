import type { Attachment } from 'svelte/attachments';
import { forEachPiece, measurePolyline, type Point } from './landing-page-hero-polyline';
import {
	createSignalRenderer,
	INSTANCE_CAPACITY,
	INSTANCE_FLOATS,
	LIGHT_CAPACITY,
} from './landing-page-hero-signal-renderer';
import { RECORDING_CAPTURES } from './landing-page-main-features';
import { planRecordingPath } from './landing-page-runtime-recording-path';

const FRAME_MS = 1000 / 30;
const MAX_STEP_SECONDS = 0.1;
const MAX_SCALE = 2;
const MAX_DRAWING_PIXELS = 1_600_000;
const TRAIL = 40;
const PACKET_TRAIL = 18;
const LEG = 0.52;
const CAPTURE = 0.3;
const FLASH = 0.4;
const SCRAMBLE = 0.55;
const EVERY = 3.7;
const FIRST = 0.6;
const LIGHT_PEAK = 0.42;
const LIGHT_RADIUS = 48;
const GLYPHS = '0123456789abcdef';
const QUIET_OFFSTAGE = { left: -1e6, top: -1e6, right: -1e6, bottom: -1e6 };

type Renderer = NonNullable<ReturnType<typeof createSignalRenderer>>;

type CaptureView = {
	progress: number;
	arriving: boolean;
	sku: string;
	holdId: string;
};

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const scramble = (target: string, progress: number, salt: number) => {
	if (progress >= 1) return target;
	const tick = Math.floor(progress * 20);
	const reveal = Math.floor(progress * (target.length + 1));
	let out = '';
	for (let index = 0; index < target.length; index++) {
		const ch = target[index];
		if (index < reveal || !/[0-9a-z]/i.test(ch)) {
			out += ch;
			continue;
		}
		out += GLYPHS[((salt + index * 17 + tick * 31) >>> 0) % GLYPHS.length];
	}
	return out;
};

export const attachRecordingMotion = (
	onCapture: (view: CaptureView) => void,
): Attachment<HTMLCanvasElement> => {
	return (canvas) => {
		const stage = canvas.parentElement;
		if (!stage) return;

		let stopped = false;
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
		let time = 0;
		let pulse = FIRST;
		let capturedAt = -1;
		let captureIndex = 0;
		let scrambleStart = -1;
		let frame = 0;
		let previousTime: number | undefined;
		let lastPaint = -Infinity;
		let playing = false;
		let started = false;
		let dirty = true;
		let lastView = '';

		const emit = (progress: number, arriving: boolean) => {
			const decode =
				scrambleStart < 0 ? 1 : Math.min(1, Math.max(0, (time - scrambleStart) / SCRAMBLE));
			const target = RECORDING_CAPTURES[captureIndex];
			const view: CaptureView = {
				progress,
				arriving,
				sku: scramble(target.sku, decode, captureIndex * 2 + 3),
				holdId: scramble(target.holdId, decode, captureIndex * 2 + 9),
			};
			const key = `${view.progress.toFixed(3)}|${arriving}|${view.sku}|${view.holdId}`;
			if (key === lastView) return;
			lastView = key;
			onCapture(view);
		};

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

		const writeTrail = (
			count: number,
			points: Point[],
			elapsed: number,
			duration: number,
			peak: number,
			weight: number,
			trail: number,
			headed: boolean,
		) => {
			const line = measurePolyline(points);
			if (line.length < 1) return count;
			const head = elapsed * (line.length / duration);
			const tail = head - trail;
			if (head <= 0 || tail >= line.length) return count;
			const front = Math.min(head, line.length);
			const alphaAt = (distance: number) => peak * ((distance - tail) / trail) ** 1.6;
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
						weight,
						headed && toDistance >= front - 0.01 ? 1 : 0,
					],
					count * INSTANCE_FLOATS,
				);
				count += 1;
			});
			return count;
		};

		const draw = (current: Renderer) => {
			const path = planRecordingPath(canvas.clientWidth, canvas.clientHeight);
			const elapsed = time - pulse;
			const local = elapsed - LEG;
			const sending = !reducedMotion && local >= 0 && local < CAPTURE;
			const arriving = !reducedMotion && local >= CAPTURE && local < CAPTURE + FLASH;
			const progress = sending ? Math.min(1, local / CAPTURE) : -1;
			let count = 0;
			if (!reducedMotion && elapsed >= 0) {
				const { handleCheckout, reserveStock, chargePayment } = path.calls;
				if (elapsed < LEG) {
					count = writeTrail(
						count,
						[handleCheckout, reserveStock],
						elapsed,
						LEG,
						0.58,
						1.35,
						TRAIL,
						true,
					);
				} else {
					count = writeTrail(
						count,
						[reserveStock, chargePayment],
						elapsed - LEG,
						LEG,
						0.58,
						1.35,
						TRAIL,
						true,
					);
				}
				if (sending) {
					count = writeTrail(count, path.capture, local, CAPTURE, 0.95, 1.65, PACKET_TRAIL, false);
				}
			}

			const glow = sending || arriving ? LIGHT_PEAK : 0;
			lights.set([path.calls.reserveStock.x, path.calls.reserveStock.y, LIGHT_RADIUS, glow], 0);
			current.draw(instances, count, lights, glow > 0 ? 1 : 0);
			canvas.style.visibility = 'visible';
			emit(progress, arriving);
		};

		const advance = (dt: number) => {
			time += dt;
			const local = time - pulse - LEG;
			if (!reducedMotion && local >= CAPTURE && capturedAt !== pulse) {
				capturedAt = pulse;
				captureIndex = (captureIndex + 1) % RECORDING_CAPTURES.length;
				scrambleStart = time;
			}
			if (time - pulse >= EVERY) pulse += EVERY;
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
			if (!reducedMotion) playing = true;
			invalidate();
		};

		const loseContext = (event: Event) => {
			event.preventDefault();
			renderer = undefined;
			canvas.style.visibility = 'hidden';
			playing = false;
		};

		const restoreContext = () => {
			renderer = createSignalRenderer(gl);
			playing = started && !reducedMotion;
			invalidate();
		};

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
