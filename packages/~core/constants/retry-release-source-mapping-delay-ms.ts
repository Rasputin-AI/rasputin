import { HOUR_MS } from './ms-per-hour';
import { MINUTE_MS } from './ms-per-minute';

export const RETRY_RELEASE_SOURCE_MAPPING_DELAYS_MS = [
	10 * MINUTE_MS,
	20 * MINUTE_MS,
	40 * MINUTE_MS,
	60 * MINUTE_MS,
	12 * HOUR_MS,
	12 * HOUR_MS,
	12 * HOUR_MS,
	12 * HOUR_MS,
	12 * HOUR_MS,
	12 * HOUR_MS,
] as const;
