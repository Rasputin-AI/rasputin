import { untrack } from 'svelte';
import { drawerCloseMs, joinDrawers, yieldToDrawer } from './exclusive-drawers';

const prefersReducedMotion = () => {
	return (
		typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
	);
};

export const createExclusiveDrawer = (
	getOpen: () => boolean,
	close: () => void,
	getInline: () => boolean,
) => {
	let shown = $state(false);

	const seat = {
		close,
		isShown: () => shown,
		closeMs: () => drawerCloseMs(getInline()),
	};

	$effect(() => joinDrawers(seat));

	$effect(() => {
		if (!getOpen()) {
			shown = false;
			return;
		}

		const wait = untrack(() => yieldToDrawer(seat));
		if (!wait || prefersReducedMotion()) {
			shown = true;
			return;
		}

		const timer = setTimeout(() => {
			shown = true;
		}, wait);
		return () => clearTimeout(timer);
	});

	return {
		get shown() {
			return shown;
		},
	};
};
