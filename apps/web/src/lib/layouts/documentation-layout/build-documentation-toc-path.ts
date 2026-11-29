type TocTrackPosition = {
	y: number;
	depth: 0 | 1;
};

type TocTrackClipBounds = {
	top: number;
	bottom: number;
};

const DEPTH_X: Record<0 | 1, number> = { 0: 8.5, 1: 20.5 };
const BEND_SIZE = 12;

const depthX = (depth: 0 | 1) => DEPTH_X[depth];

export const buildDocumentationTocPath = (positions: TocTrackPosition[]): string => {
	if (positions.length === 0) {
		return '';
	}

	let path = `M ${depthX(positions[0].depth)} 0 L ${depthX(positions[0].depth)} ${positions[0].y}`;
	let currentDepth = positions[0].depth;
	let currentY = positions[0].y;

	for (let index = 1; index < positions.length; index += 1) {
		const { y, depth } = positions[index];
		const fromX = depthX(currentDepth);
		const toX = depthX(depth);

		if (depth === currentDepth) {
			path += ` L ${toX} ${y}`;
		} else if (depth > currentDepth) {
			const bendY = currentY + BEND_SIZE;
			path += ` L ${fromX} ${bendY} L ${toX} ${bendY + BEND_SIZE} L ${toX} ${y}`;
		} else {
			const bendY = currentY + BEND_SIZE;
			path += ` L ${fromX} ${bendY} L ${toX} ${bendY + BEND_SIZE} L ${toX} ${y}`;
		}

		currentDepth = depth;
		currentY = y;
	}

	const lastY = positions[positions.length - 1].y;
	path += ` L ${depthX(currentDepth)} ${lastY + BEND_SIZE}`;

	return path;
};

export const measureDocumentationTocPositions = (
	listRoot: HTMLElement,
	items: { id: string; depth: 0 | 1 }[],
): TocTrackPosition[] => {
	const listTop = listRoot.getBoundingClientRect().top;

	return items.map(({ id, depth }) => {
		const link = listRoot.querySelector<HTMLElement>(`[data-toc-id="${id}"]`);
		if (!link) {
			return { y: 0, depth };
		}

		const rect = link.getBoundingClientRect();
		return { y: rect.top - listTop + rect.height / 2, depth };
	});
};

export const getDocumentationTocClipBounds = (
	positions: TocTrackPosition[],
	visibleIds: Set<string>,
	items: { id: string }[],
	padding = 10,
): TocTrackClipBounds | null => {
	const visibleY = items.flatMap((item, index) => {
		if (!visibleIds.has(item.id)) {
			return [];
		}

		const position = positions[index];
		return position ? [position.y] : [];
	});

	if (visibleY.length === 0) {
		return null;
	}

	return {
		top: Math.min(...visibleY) - padding,
		bottom: Math.max(...visibleY) + padding,
	};
};
