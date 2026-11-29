const serializeJsonLd = (payload: unknown): string => {
	return JSON.stringify(payload).replaceAll('<', '\\u003c');
};

export const serializeJsonLdScript = (payload: unknown): string => {
	return `<script type="application/ld+json">${serializeJsonLd(payload)}</script>`;
};
