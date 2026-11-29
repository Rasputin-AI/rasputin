import { MS_PER_DAY } from './ms-per-day';

/** Cached source hits at a SHA are immutable; expire so we do not keep customer source forever. */
export const CODE_SNIPPET_HIT_TTL_MS = 30 * MS_PER_DAY;

/** Confirmed 404 / empty-content misses — short so a path fix takes effect the same day. */
export const CODE_SNIPPET_MISS_TTL_MS = 6 * 60 * 60 * 1000;
