function findScrollRoot(node: HTMLElement): Element | null {
	let el: HTMLElement | null = node.parentElement;

	while (el) {
		const { overflowY } = getComputedStyle(el);
		if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
			return el;
		}
		el = el.parentElement;
	}

	return null;
}

export function attachInfiniteScrollSentinel(
	node: HTMLElement,
	rootMargin: string,
	onLoadMore: () => void,
) {
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) onLoadMore();
			}
		},
		{ root: findScrollRoot(node), rootMargin, threshold: 0 },
	);
	observer.observe(node);
	return () => observer.disconnect();
}
