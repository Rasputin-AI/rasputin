const getDocumentationScrollRoot = (): HTMLElement | null =>
	document.querySelector<HTMLElement>('[data-documentation-scroll-root]');

export const scrollDocumentationToTop = (): void => {
	getDocumentationScrollRoot()?.scrollTo({ top: 0 });
};

const resolveDocumentationHeading = (contentRoot: HTMLElement, id: string): HTMLElement | null =>
	contentRoot.querySelector<HTMLElement>(`#${CSS.escape(id)}`);

export const scrollToDocumentationHeading = (
	contentRoot: HTMLElement,
	id: string,
	behavior: ScrollBehavior = 'smooth',
): void => {
	const heading = resolveDocumentationHeading(contentRoot, id);
	if (!heading) {
		return;
	}

	heading.scrollIntoView({ behavior, block: 'start' });
	history.replaceState(null, '', `#${id}`);
};

export const scrollToDocumentationHeadingWhenReady = (
	contentRoot: HTMLElement,
	id: string,
	behavior: ScrollBehavior = 'auto',
): (() => void) => {
	if (!id) {
		return () => {};
	}

	let frame = 0;
	let retries = 0;
	let mutationObserver: MutationObserver | undefined;
	let destroyed = false;

	const stopWatching = () => {
		mutationObserver?.disconnect();
		mutationObserver = undefined;
	};

	const tryScroll = () => {
		if (destroyed) {
			return true;
		}

		const heading = resolveDocumentationHeading(contentRoot, id);
		if (heading) {
			heading.scrollIntoView({ behavior, block: 'start' });
			stopWatching();
			return true;
		}

		return false;
	};

	const scheduleTryScroll = () => {
		if (tryScroll() || destroyed || retries >= 30) {
			return;
		}

		retries += 1;
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(scheduleTryScroll);
	};

	if (!tryScroll()) {
		mutationObserver = new MutationObserver(scheduleTryScroll);
		mutationObserver.observe(contentRoot, { childList: true, subtree: true });
		scheduleTryScroll();
	}

	return () => {
		destroyed = true;
		cancelAnimationFrame(frame);
		stopWatching();
	};
};
