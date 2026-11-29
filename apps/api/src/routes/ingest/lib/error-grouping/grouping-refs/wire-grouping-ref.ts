const GROUPING_REF_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const wireGroupingRef = (value: string | undefined): string | undefined => {
	if (value === undefined) return undefined;
	const trimmed = value.trim();
	if (!GROUPING_REF_UUID.test(trimmed)) return undefined;
	return trimmed;
};
