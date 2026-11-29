import { fly } from 'svelte/transition';

export const prefersReducedMotion = () => {
	return (
		typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
	);
};

export const enterInvestigationContent = (node: Element, { enabled = false } = {}) => {
	return fly(node, { y: 4, duration: enabled && !prefersReducedMotion() ? 180 : 0 });
};
