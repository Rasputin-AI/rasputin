import { GIB_BYTES } from '~core/constants';

export const formatGib = (bytes: number): string => {
	const gib = bytes / GIB_BYTES;
	const text = Number.isInteger(gib) ? String(gib) : String(Math.round(gib * 100) / 100);
	return `${text} GB`;
};
