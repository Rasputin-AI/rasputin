export const normalizeAllowedOrigins = (
	origins: string[],
): { origins: string[] } | { error: string } => {
	const normalized: string[] = [];
	for (const raw of origins) {
		const trimmed = raw.trim();
		if (!trimmed) continue;
		try {
			const url = new URL(trimmed);
			if (url.username || url.password) {
				return { error: `Invalid origin: ${trimmed}` };
			}
			if (url.protocol !== 'http:' && url.protocol !== 'https:') {
				return { error: `Invalid origin: ${trimmed}` };
			}
			normalized.push(url.origin);
		} catch {
			return { error: `Invalid origin: ${trimmed}` };
		}
	}
	return { origins: [...new Set(normalized)] };
};
