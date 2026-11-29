import { MediaQuery } from 'svelte/reactivity';
import { animateCallSignals } from './landing-page-hero-call-signals';
import {
	rectDelay,
	revealDelays,
	shouldDismissCard,
	watchHeroFrame,
	waveDuration,
} from './landing-page-hero-reveal';
import { connectedFunctions, SAMPLE_RUNS, type SampleRun } from './landing-page-hero-sample-runs';
import {
	compactNodes,
	detailCardHeight,
	FALLBACK_WIDE,
	type HeroFrame,
	placeDetailCard,
	placeNodes,
	quietArea,
} from './landing-page-hero-stage-layout';

type GlowSink = { set: (value: boolean) => void };

export const createLandingPageHeroSampleRun = (
	getCopy: () => HTMLElement | undefined,
	glow: GlowSink,
) => {
	let run = $state.raw(SAMPLE_RUNS[0]);
	let selected = $state(SAMPLE_RUNS[0].defaultFunction);
	let cardOpen = $state(false);
	let invite = $state(false);
	let inspected = $state<number>();
	let flash = $state<{ node: number; key: number }>();
	let frame = $state.raw<HeroFrame>(FALLBACK_WIDE);
	let ready = $state(false);
	let waving = $state(false);
	let gliding = $state(false);
	let startedAt = 0;
	let flashCount = 0;
	let canvas = $state<HTMLCanvasElement>();
	let stage = $state<HTMLElement>();

	const reducedMotion = new MediaQuery('(prefers-reduced-motion: reduce)');
	const wide = new MediaQuery('(width >= 80rem)', true);
	const phone = new MediaQuery('(width < 40rem)');
	const linked = $derived(connectedFunctions(run, inspected));
	const nodes = $derived(wide.current ? placeNodes(run, frame) : compactNodes(run));
	const delays = $derived(revealDelays(nodes, frame));
	const quiet = $derived(wide.current ? quietArea(frame) : undefined);
	const cardAt = $derived(
		placeDetailCard(
			nodes[selected],
			nodes,
			frame,
			detailCardHeight(!!run.functions[selected].note),
		),
	);
	const shown = $derived(ready || !wide.current);
	const switcherDelay = $derived(rectDelay(frame.switcher, frame));
	const cardDelay = $derived(`${delays[selected]}ms`);

	const switchRun = (next: SampleRun) => {
		if (next === run) return;
		run = next;
		selected = next.defaultFunction;
		inspected = undefined;
		flash = undefined;
		if (reducedMotion.current || !wide.current) return;
		gliding = true;
		setTimeout(() => (gliding = false), 620);
	};

	const dismiss = (event: Event) => {
		const copy = getCopy();
		if (shouldDismissCard(event, copy?.closest('section') ?? null)) cardOpen = false;
	};

	const selectFunction = (index: number) => {
		selected = index;
		cardOpen = true;
		invite = false;
	};

	const inspectFunction = (index: number) => {
		inspected = index;
		flash = { node: index, key: ++flashCount };
	};

	const releaseFunction = (index: number) => {
		if (inspected !== index) return;
		inspected = undefined;
		flash = undefined;
	};

	$effect(() => {
		const copy = getCopy();
		if (!copy) return;
		return watchHeroFrame(copy, (next) => {
			frame = next;
			if (ready || (wide.current && next.switcher.right <= next.switcher.left)) return;
			ready = true;
			if (reducedMotion.current || (!wide.current && !phone.current)) {
				glow.set(true);
				return;
			}
			startedAt = performance.now();
			waving = true;
			setTimeout(() => {
				waving = false;
				glow.set(true);
				if (!cardOpen && !phone.current) invite = true;
			}, waveDuration(next));
		});
	});

	$effect(() => {
		const copy = getCopy();
		if (!copy || !ready || !stage || !canvas || reducedMotion.current) return;
		const started = startedAt;
		return animateCallSignals(canvas, stage, copy, () => ({
			run,
			flash,
			nodes,
			quiet,
			delays: waving ? delays : undefined,
			startedAt: waving ? started : undefined,
		}));
	});

	return {
		get run() {
			return run;
		},
		get frame() {
			return frame;
		},
		get canvas() {
			return canvas;
		},
		set canvas(value) {
			canvas = value;
		},
		get stage() {
			return stage;
		},
		set stage(value) {
			stage = value;
		},
		get nodes() {
			return nodes;
		},
		get delays() {
			return delays;
		},
		get selected() {
			return selected;
		},
		get cardOpen() {
			return cardOpen;
		},
		get cardAt() {
			return cardAt;
		},
		get linked() {
			return linked;
		},
		get flash() {
			return flash;
		},
		get quiet() {
			return quiet;
		},
		get shown() {
			return shown;
		},
		get waving() {
			return waving;
		},
		get phone() {
			return phone.current;
		},
		get gliding() {
			return gliding;
		},
		get invite() {
			return invite;
		},
		get switcherDelay() {
			return switcherDelay;
		},
		get cardDelay() {
			return cardDelay;
		},
		switchRun,
		dismiss,
		selectFunction,
		inspectFunction,
		releaseFunction,
	};
};
