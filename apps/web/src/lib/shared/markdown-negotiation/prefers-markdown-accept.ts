const MARKDOWN_TYPES = new Set(['text/markdown', 'text/x-markdown', 'application/markdown']);
const HTML_TYPES = new Set(['text/html', 'application/xhtml+xml']);

const qualityForType = (header: string, types: Set<string>): number | null => {
	let best: number | null = null;

	for (const part of header.split(',')) {
		const [rawType, ...params] = part.split(';').map((piece) => piece.trim());
		if (!rawType) continue;

		const type = rawType.toLowerCase();
		if (type === '*/*' || type.endsWith('/*')) continue;
		if (!types.has(type)) continue;

		const qParam = params.find((param) => param.toLowerCase().startsWith('q='));
		const quality = qParam ? Number.parseFloat(qParam.slice(2)) : 1;
		if (!Number.isFinite(quality) || quality <= 0) continue;

		if (best === null || quality > best) best = quality;
	}

	return best;
};

export const prefersMarkdownAccept = (acceptHeader: string | null): boolean => {
	if (!acceptHeader) return false;

	const markdownQuality = qualityForType(acceptHeader, MARKDOWN_TYPES);
	if (markdownQuality === null) return false;

	const htmlQuality = qualityForType(acceptHeader, HTML_TYPES);
	if (htmlQuality === null) return true;

	return markdownQuality > htmlQuality;
};
