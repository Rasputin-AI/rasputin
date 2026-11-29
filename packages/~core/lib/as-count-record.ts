import type { Json } from '~db/types';

export const asCountRecord = (json: Json): Record<string, number> => {
	if (typeof json !== 'object' || json === null || Array.isArray(json)) {
		return {};
	}

	const out: Record<string, number> = {};
	for (const [key, value] of Object.entries(json)) {
		if (typeof value === 'number' && Number.isFinite(value)) {
			out[key] = value;
		}
	}

	return out;
};
