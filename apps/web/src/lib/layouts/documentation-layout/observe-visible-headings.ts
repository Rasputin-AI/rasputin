import { afterNavigate } from '$app/navigation';

const resolveHeading = (contentRoot: HTMLElement, id: string): HTMLElement | null =>
	contentRoot.querySelector<HTMLElement>(`#${CSS.escape(id)}`);

const isHeadingVisible = (heading: HTMLElement, scrollRoot: HTMLElement): boolean => {
	const rootRect = scrollRoot.getBoundingClientRect();
	const headingRect = heading.getBoundingClientRect();

	return headingRect.bottom > rootRect.top && headingRect.top < rootRect.bottom;
};

const collectVisibleHeadingIds = (
	contentRoot: HTMLElement,
	headingIds: string[],
	scrollRoot: HTMLElement,
): Set<string> => {
	const visibleIds = new Set<string>();

	for (const id of headingIds) {
		const heading = resolveHeading(contentRoot, id);
		if (heading && isHeadingVisible(heading, scrollRoot)) {
			visibleIds.add(id);
		}
	}

	return visibleIds;
};

const allHeadingsPresent = (contentRoot: HTMLElement, headingIds: string[]): boolean => {
	return headingIds.every((id) => resolveHeading(contentRoot, id) !== null);
};

export const observeVisibleHeadings = (
	contentRoot: HTMLElement,
	headingIds: string[],
	scrollRoot: HTMLElement,
	onChange: (visibleIds: Set<string>) => void,
): (() => void) => {
	if (headingIds.length === 0) {
		return () => {};
	}

	const updateVisibleHeadings = () => {
		onChange(collectVisibleHeadingIds(contentRoot, headingIds, scrollRoot));
	};

	let mutationObserver: MutationObserver | undefined;

	const stopWatchingForHeadings = () => {
		mutationObserver?.disconnect();
		mutationObserver = undefined;
	};

	const syncVisibleHeadings = () => {
		updateVisibleHeadings();

		if (allHeadingsPresent(contentRoot, headingIds)) {
			stopWatchingForHeadings();
		} else if (!mutationObserver) {
			mutationObserver = new MutationObserver(syncVisibleHeadings);
			mutationObserver.observe(contentRoot, { childList: true, subtree: true });
		}
	};

	let frame = 0;
	let retries = 0;
	const maxRetries = 30;

	const scheduleSync = () => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(() => {
			syncVisibleHeadings();
			if (!allHeadingsPresent(contentRoot, headingIds) && !destroyed && retries < maxRetries) {
				retries += 1;
				scheduleSync();
			}
		});
	};

	scrollRoot.addEventListener('scroll', updateVisibleHeadings, { passive: true });
	window.addEventListener('resize', updateVisibleHeadings, { passive: true });

	let destroyed = false;
	afterNavigate(() => {
		if (!destroyed) {
			syncVisibleHeadings();
		}
	});

	syncVisibleHeadings();
	scheduleSync();

	return () => {
		destroyed = true;
		cancelAnimationFrame(frame);
		stopWatchingForHeadings();
		scrollRoot.removeEventListener('scroll', updateVisibleHeadings);
		window.removeEventListener('resize', updateVisibleHeadings);
	};
};
