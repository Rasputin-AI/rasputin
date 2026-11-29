import type { Attachment } from 'svelte/attachments';
import { ERROR_CELL, planErrorScene, SURGE_TRAIL } from './landing-page-error-monitoring-path';
import { createSignalRenderer, LIGHT_CAPACITY } from './landing-page-hero-signal-renderer';
import { ERROR_MESSAGES } from './landing-page-main-features';

const FRAME_MS = 1000 / 30;
const MAX_STEP_SECONDS = 0.1;
const MAX_SCALE = 2;
const MAX_DRAWING_PIXELS = 1_600_000;
const SWEEP = 1.5;
const PERIOD = 7;
const FADE = 2;
const ORIGIN_GLOW = 0.12;
const LEAD_GLOW = 0.16;
const QUIET_OFFSTAGE = { left: -1e6, top: -1e6, right: -1e6, bottom: -1e6 };

type Renderer = NonNullable<ReturnType<typeof createSignalRenderer>>;

type ViewBlip = {
	id: string;
	x: number;
	y: number;
	opacity: number;
	label?: string;
};

type ErrorView = {
	leading: number;
	blips: ViewBlip[];
};

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const mix = (from: number, to: number, dist: number, leading: number) => {
	if (leading < 0) return to;
	const age = leading - dist;
	if (age < 0) return from;
	return from + (to - from) * Math.min(1, age / FADE);
};

const messageAt = (pulse: number) => {
	const index = ((pulse % ERROR_MESSAGES.length) + ERROR_MESSAGES.length) % ERROR_MESSAGES.length;
	return ERROR_MESSAGES[index] ?? 'Inventory service timed out.';
};

export const attachErrorMotion = (
	onView: (view: ErrorView) => void,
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

		const lights = new Float32Array(LIGHT_CAPACITY * 4);
		const emptyInstances = new Float32Array(0);
		let scene = planErrorScene(canvas.clientWidth || 532, canvas.clientHeight || 352);
		let time = 0;
		let lastLocal = 0;
		let leading = -1;
		let pulse = 0;
		let frame = 0;
		let previousTime: number | undefined;
		let lastPaint = -Infinity;
		let playing = false;
		let started = false;
		let dirty = true;
		let lastView = '';

		const collectBlips = (): ViewBlip[] => {
			const incoming = scene.sweeps[pulse % scene.sweeps.length];
			const outgoing = pulse > 0 ? scene.sweeps[(pulse - 1) % scene.sweeps.length] : undefined;
			const blips: ViewBlip[] = [];
			if (outgoing) {
				const label = messageAt(pulse - 1);
				for (const [index, at] of outgoing.blips.entries()) {
					const opacity = mix(1, 0, at.dist, leading);
					if (opacity <= 0.04) continue;
					blips.push({
						id: `out-${pulse}-${index}`,
						x: at.x,
						y: at.y,
						opacity,
						label: index === 0 ? label : undefined,
					});
				}
			}
			if (incoming) {
				const label = messageAt(pulse);
				for (const [index, at] of incoming.blips.entries()) {
					const opacity = mix(0, 1, at.dist, leading);
					if (opacity <= 0.04) continue;
					blips.push({
						id: `in-${pulse}-${index}`,
						x: at.x,
						y: at.y,
						opacity,
						label: index === 0 ? label : undefined,
					});
				}
			}
			return blips;
		};

		const emit = () => {
			const blips = collectBlips();
			const key = `${leading.toFixed(2)}|${blips.map((blip) => `${blip.id}:${blip.opacity.toFixed(2)}`).join()}`;
			if (key === lastView) return;
			lastView = key;
			onView({ leading, blips });
		};

		if (!gl || !renderer) {
			leading = -1;
			emit();
			return () => {
				stopped = true;
			};
		}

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
			scene = planErrorScene(width, height);
			return true;
		};

		const draw = (current: Renderer) => {
			let lightCount = 0;
			if (!reducedMotion && leading >= 0) {
				const leadY = scene.origin.y - leading * ERROR_CELL;
				lights.set([scene.origin.x, scene.origin.y, 40, ORIGIN_GLOW], lightCount * 4);
				lightCount += 1;
				lights.set([scene.origin.x, leadY, 56, LEAD_GLOW], lightCount * 4);
				lightCount += 1;
			}
			current.draw(emptyInstances, 0, lights, lightCount);
			canvas.style.visibility = 'visible';
			emit();
		};

		const advance = (dt: number) => {
			if (reducedMotion) return;
			time += dt;
			const local = time % PERIOD;
			if (local < lastLocal) pulse += 1;
			lastLocal = local;
			leading = local < SWEEP ? (local / SWEEP) * (scene.maxDist + SURGE_TRAIL) : -1;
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
			if (reducedMotion) {
				leading = -1;
				pulse = 0;
			} else {
				playing = true;
			}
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
