import type { Attachment } from 'svelte/attachments';
import {
	type GridCell,
	type GridLayout,
	gridRange,
	type HuntBug,
	type HuntShard,
	intersection,
	layoutFromBox,
	perchBeside,
	readGridLayout,
	settledHunt,
} from './landing-page-debugging-agent-path';
import type { Point } from './landing-page-hero-polyline';
import {
	createSignalRenderer,
	INSTANCE_CAPACITY,
	INSTANCE_FLOATS,
	LIGHT_CAPACITY,
} from './landing-page-hero-signal-renderer';

const FRAME_MS = 1000 / 30;
const MAX_STEP_SECONDS = 0.1;
const MAX_SCALE = 2;
const MAX_DRAWING_PIXELS = 1_600_000;
const AIM = 0.4;
const FIRE = 0.2;
const BURST = 0.5;
const SETTLE = 0.36;
const APPEAR = 0.45;
const SPAWN_AFTER = 0.55;
const SPEED = 240;
const SHARDS = 12;
const LIVE = 3;
const QUIET_OFFSTAGE = { left: -1e6, top: -1e6, right: -1e6, bottom: -1e6 };

type Renderer = NonNullable<ReturnType<typeof createSignalRenderer>>;
type Phase = 'travel' | 'aim' | 'fire' | 'burst' | 'settle';

type Bug = GridCell & { id: number; appearAt: number };

type Hunt = {
	phase: Phase;
	t0: number;
	travel: number;
	from: Point;
	perch: Point;
	target: Point;
	bugId: number;
};

type Shard = {
	id: number;
	ox: number;
	oy: number;
	dx: number;
	dy: number;
	size: number;
	born: number;
	horizontal: boolean;
};

type HuntView = {
	mascot: Point;
	bugs: HuntBug[];
	shards: HuntShard[];
};

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const smooth = (t: number) => t * t * (3 - 2 * t);

const lerp = (from: Point, to: Point, t: number): Point => ({
	x: from.x + (to.x - from.x) * t,
	y: from.y + (to.y - from.y) * t,
});

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const attachDebuggingMotion = (
	onView: (view: HuntView) => void,
): Attachment<HTMLCanvasElement> => {
	return (canvas) => {
		const stage = canvas.parentElement;
		if (!stage) return;
		const gridEl = stage.querySelector('.grid');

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
			onView(settledHunt(canvas.clientWidth || 532, canvas.clientHeight || 352));
			return () => {
				stopped = true;
			};
		}

		const instances = new Float32Array(INSTANCE_CAPACITY * INSTANCE_FLOATS);
		const lights = new Float32Array(LIGHT_CAPACITY * 4);
		let time = 0;
		let rng = 0x9e3779b9;
		let nextId = 1;
		let bugs: Bug[] = [];
		let hunt: Hunt | undefined;
		let shards: Shard[] = [];
		let spawnAt = -1;
		let lastTargetId = -1;
		let mascot: Point = { x: 266, y: 176 };
		let frame = 0;
		let previousTime: number | undefined;
		let lastPaint = -Infinity;
		let playing = false;
		let started = false;
		let dirty = true;
		let lastView = '';

		const rand = () => {
			rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
			return rng / 4294967296;
		};

		const emit = (view: HuntView) => {
			const key = `${view.mascot.x.toFixed(1)}|${view.mascot.y.toFixed(1)}|${view.bugs.map((bug) => `${bug.id}:${bug.opacity.toFixed(2)}`).join(',')}|${view.shards.map((shard) => `${shard.x.toFixed(0)}:${shard.opacity.toFixed(2)}`).join(',')}`;
			if (key === lastView) return;
			lastView = key;
			onView(view);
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

		const writeLine = (
			count: number,
			from: Point,
			to: Point,
			alpha: number,
			weight: number,
			headed: boolean,
		) => {
			if (count >= INSTANCE_CAPACITY || alpha <= 0.02) return count;
			instances.set(
				[from.x, from.y, to.x, to.y, alpha, alpha, weight, headed ? 1 : 0],
				count * INSTANCE_FLOATS,
			);
			return count + 1;
		};

		const layoutNow = (): GridLayout =>
			gridEl instanceof HTMLElement && gridEl.clientWidth > 0
				? readGridLayout(gridEl)
				: layoutFromBox(canvas.clientWidth || 532, canvas.clientHeight || 352);

		const occupied = (cell: GridCell) =>
			bugs.some((bug) => Math.max(Math.abs(bug.col - cell.col), Math.abs(bug.row - cell.row)) < 2);

		const pickCell = (layout: GridLayout): GridCell | undefined => {
			const range = gridRange(layout);
			const free: GridCell[] = [];
			for (let col = range.colMin; col <= range.colMax; col++) {
				for (let row = range.rowMin; row <= range.rowMax; row++) {
					const cell = { col, row };
					if (!occupied(cell)) free.push(cell);
				}
			}
			if (free.length === 0) {
				for (let col = range.colMin; col <= range.colMax; col++) {
					for (let row = range.rowMin; row <= range.rowMax; row++) {
						if (!bugs.some((bug) => bug.col === col && bug.row === row)) {
							free.push({ col, row });
						}
					}
				}
			}
			if (free.length === 0) return;
			return free[Math.floor(rand() * free.length)];
		};

		const spawnBug = (layout: GridLayout, appearAt: number) => {
			const cell = pickCell(layout);
			if (!cell) return;
			bugs.push({ id: nextId, col: cell.col, row: cell.row, appearAt });
			nextId += 1;
		};

		const pickTarget = (layout: GridLayout) => {
			let best: Bug | undefined;
			let bestDistance = -1;
			for (const bug of bugs) {
				if (bug.id === lastTargetId) continue;
				if (time - bug.appearAt < APPEAR * 0.5) continue;
				const at = intersection(bug, layout);
				const distance = Math.hypot(at.x - mascot.x, at.y - mascot.y);
				if (distance > bestDistance) {
					best = bug;
					bestDistance = distance;
				}
			}
			return best ?? bugs.find((bug) => bug.id !== lastTargetId) ?? bugs[0];
		};

		const startHunt = (layout: GridLayout) => {
			const bug = pickTarget(layout);
			if (!bug) return;
			const target = intersection(bug, layout);
			const perch = perchBeside(target, layout.width);
			const travel = clamp(Math.hypot(perch.x - mascot.x, perch.y - mascot.y) / SPEED, 0.5, 1.3);
			hunt = {
				phase: 'travel',
				t0: time,
				travel,
				from: { ...mascot },
				perch,
				target,
				bugId: bug.id,
			};
		};

		const breakTarget = () => {
			if (!hunt) return;
			const origin = hunt.target;
			bugs = bugs.filter((bug) => bug.id !== hunt?.bugId);
			lastTargetId = hunt.bugId;
			spawnAt = time + SPAWN_AFTER;
			shards = Array.from({ length: SHARDS }, (_, index) => {
				const angle = (index / SHARDS) * Math.PI * 2 + rand() * 0.4;
				const reach = 34 + rand() * 22;
				return {
					id: nextId + index,
					ox: origin.x,
					oy: origin.y,
					dx: Math.cos(angle) * reach,
					dy: Math.sin(angle) * reach,
					size: 6 + rand() * 4,
					born: time,
					horizontal: index % 2 === 0,
				};
			});
		};

		const stepHunt = (layout: GridLayout) => {
			if (spawnAt >= 0 && time >= spawnAt && bugs.length < LIVE) {
				spawnBug(layout, time);
				spawnAt = bugs.length < LIVE ? time + 0.35 : -1;
			}
			shards = shards.filter((shard) => time - shard.born < BURST);
			if (!hunt) {
				startHunt(layout);
				return;
			}
			const elapsed = time - hunt.t0;
			if (hunt.phase === 'travel' && elapsed >= hunt.travel) {
				hunt = { ...hunt, phase: 'aim', t0: time };
			} else if (hunt.phase === 'aim' && elapsed >= AIM) {
				hunt = { ...hunt, phase: 'fire', t0: time };
			} else if (hunt.phase === 'fire' && elapsed >= FIRE) {
				breakTarget();
				hunt = { ...hunt, phase: 'burst', t0: time };
			} else if (hunt.phase === 'burst' && elapsed >= BURST) {
				hunt = { ...hunt, phase: 'settle', t0: time };
			} else if (hunt.phase === 'settle' && elapsed >= SETTLE) {
				hunt = undefined;
				startHunt(layout);
			}
		};

		const mascotAt = (): Point => {
			if (!hunt) return mascot;
			if (hunt.phase !== 'travel') return hunt.perch;
			const t = hunt.travel <= 0 ? 1 : Math.min(1, (time - hunt.t0) / hunt.travel);
			return lerp(hunt.from, hunt.perch, smooth(t));
		};

		const viewBugs = (layout: GridLayout): HuntBug[] =>
			bugs.map((bug) => {
				const at = intersection(bug, layout);
				const appear = clamp((time - bug.appearAt) / APPEAR, 0, 1);
				const active = hunt?.bugId === bug.id && hunt.phase !== 'burst';
				return {
					id: bug.id,
					x: at.x,
					y: at.y,
					opacity: appear * (active ? 1 : 0.72),
				};
			});

		const viewShards = (): HuntShard[] =>
			shards.map((shard) => {
				const t = clamp((time - shard.born) / BURST, 0, 1);
				const ease = 1 - (1 - t) * (1 - t);
				return {
					id: shard.id,
					x: shard.ox + shard.dx * ease,
					y: shard.oy + shard.dy * ease,
					size: shard.size * (1 - t * 0.2),
					opacity: 1 - t,
				};
			});

		const draw = (current: Renderer) => {
			const layout = layoutNow();
			if (reducedMotion) {
				current.draw(instances, 0, lights, 0);
				canvas.style.visibility = 'visible';
				emit(settledHunt(layout.width, layout.height));
				return;
			}

			const range = gridRange(layout);
			for (const bug of bugs) {
				bug.col = clamp(bug.col, range.colMin, range.colMax);
				bug.row = clamp(bug.row, range.rowMin, range.rowMax);
			}
			if (hunt) {
				const tracked = bugs.find((bug) => bug.id === hunt?.bugId);
				if (tracked) {
					hunt.target = intersection(tracked, layout);
					hunt.perch = perchBeside(hunt.target, layout.width);
				}
			}
			stepHunt(layout);
			mascot = mascotAt();
			let count = 0;
			if (hunt?.phase === 'fire') {
				const progress = Math.min(1, (time - hunt.t0) / FIRE);
				const span = Math.hypot(hunt.target.x - mascot.x, hunt.target.y - mascot.y) || 1;
				const eye = {
					x: mascot.x + ((hunt.target.x - mascot.x) / span) * 14,
					y: mascot.y + ((hunt.target.y - mascot.y) / span) * 14,
				};
				const head = lerp(eye, hunt.target, progress);
				count = writeLine(count, eye, head, 1, 1.45, true);
			}
			for (const shard of shards) {
				const t = clamp((time - shard.born) / BURST, 0, 1);
				const ease = 1 - (1 - t) * (1 - t);
				const x = shard.ox + shard.dx * ease;
				const y = shard.oy + shard.dy * ease;
				const size = shard.size * (1 - t * 0.2);
				const half = size / 2;
				const from = shard.horizontal ? { x: x - half, y } : { x, y: y - half };
				const to = shard.horizontal ? { x: x + half, y } : { x, y: y + half };
				count = writeLine(count, from, to, 1 - t, size, false);
			}
			const glow =
				hunt?.phase === 'fire'
					? 0.28
					: hunt?.phase === 'burst'
						? 0.5 * (1 - (time - hunt.t0) / BURST)
						: 0;
			if (hunt && glow > 0.02) {
				lights.set([hunt.target.x, hunt.target.y, 42, glow], 0);
			}
			current.draw(instances, count, lights, glow > 0.02 ? 1 : 0);
			canvas.style.visibility = 'visible';
			emit({ mascot, bugs: viewBugs(layout), shards: viewShards() });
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
				if (playing) time += Math.min(dt, MAX_STEP_SECONDS);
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

		const seedScene = () => {
			const layout = layoutNow();
			const settled = settledHunt(layout.width, layout.height);
			mascot = { x: layout.width / 2, y: layout.height / 2 };
			bugs = settled.bugs.map((bug, index) => ({
				id: bug.id,
				col: Math.round((bug.x - layout.originX) / layout.cellX),
				row: Math.round((bug.y - layout.originY) / layout.cellY),
				appearAt: index === 2 ? -0.15 : -1,
			}));
			nextId = settled.bugs.length;
			startHunt(layout);
		};

		const start = () => {
			if (started || stopped) return;
			started = true;
			if (reducedMotion) {
				onView(settledHunt(canvas.clientWidth || 532, canvas.clientHeight || 352));
			} else {
				seedScene();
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

		let intersectionObserver: IntersectionObserver | undefined;
		if (reducedMotion || typeof IntersectionObserver === 'undefined') {
			start();
		} else {
			intersectionObserver = new IntersectionObserver((entries) => {
				const visible = entries.some((entry) => entry.isIntersecting);
				if (!started) {
					if (visible) start();
					return;
				}
				setPlaying(visible);
			});
			intersectionObserver.observe(stage);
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
			intersectionObserver?.disconnect();
			dimensions.disconnect();
			theme.disconnect();
			document.removeEventListener('visibilitychange', invalidate);
			canvas.removeEventListener('webglcontextlost', loseContext);
			canvas.removeEventListener('webglcontextrestored', restoreContext);
			renderer?.dispose();
		};
	};
};
