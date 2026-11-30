import { z } from 'zod';
import {
	FUNCTION_LIST_ACTIVITIES,
	FUNCTION_LIST_RANGES,
	FUNCTION_LIST_SORTS,
} from '~core/constants/function-explorer';
import type { FunctionListActivity, FunctionListRange, FunctionListSort } from '~core/data-types';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import { type Environment, environmentSchema } from '../../../schemas/schema-primitives';

const cursorSchema = z.object({
	projectId: z.string(),
	environment: environmentSchema,
	range: z.enum(FUNCTION_LIST_RANGES),
	sort: z.enum(FUNCTION_LIST_SORTS),
	q: z.string().max(200),
	named: z.boolean().default(false),
	activity: z.enum(FUNCTION_LIST_ACTIVITIES).default('all'),
	from: z.iso.datetime(),
	to: z.iso.datetime(),
	sortValue: z
		.string()
		.regex(/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i)
		.max(100)
		.nullable(),
	logicalKey: z.string().regex(/^[0-9a-f]{64}$/),
	release: z.union([z.literal(''), z.string().regex(/^[0-9a-f]{7,40}$/)]),
	executionTypeId: z.string().max(200).default(''),
});

export type FunctionListCursor = z.infer<typeof cursorSchema>;

type FunctionListFilters = {
	projectId: string;
	environment: Environment;
	range: FunctionListRange;
	sort: FunctionListSort;
	q: string;
	named?: boolean;
	activity: FunctionListActivity;
	from?: string;
	to?: string;
	executionTypeId?: string;
};

export type FunctionListQuery = Omit<FunctionListFilters, 'from' | 'to' | 'named'> & {
	activity: FunctionListActivity;
	named: boolean;
	from: Date;
	to: Date;
	after: FunctionListCursor | null;
};

export const resolveFunctionListQuery = (
	filters: FunctionListFilters,
	cursor?: string,
	now = new Date(),
): FunctionListQuery | null => {
	const to = new Date(Math.floor(now.getTime() / 60_000) * 60_000);

	if (!cursor) {
		const window = resolveFunctionTimeWindow(filters, now);
		if (!window) return null;

		return {
			...filters,
			activity: filters.activity,
			named: Boolean(filters.named),
			from: window.from,
			to: window.to,
			after: null,
		};
	}

	try {
		const parsed = cursorSchema.safeParse(JSON.parse(Buffer.from(cursor, 'base64url').toString()));
		if (!parsed.success) return null;

		const after = parsed.data;
		const position = after.sortValue;

		if (position !== null) {
			if (after.sort === 'calls' && !/^\d+$/.test(position)) return null;
			if (after.sort === 'average' && !Number.isFinite(Number(position))) {
				return null;
			}
		}

		if (
			after.projectId !== filters.projectId ||
			after.environment !== filters.environment ||
			after.range !== filters.range ||
			after.sort !== filters.sort ||
			after.q !== filters.q ||
			after.named !== Boolean(filters.named) ||
			after.activity !== filters.activity ||
			(after.executionTypeId || '') !== (filters.executionTypeId || '')
		) {
			return null;
		}

		const from = new Date(after.from);
		const end = new Date(after.to);

		const window = resolveFunctionTimeWindow(
			{ range: filters.range, from: after.from, to: after.to },
			now,
		);
		if (
			!window ||
			end > to ||
			(filters.from !== undefined && new Date(filters.from).getTime() !== from.getTime()) ||
			(filters.to !== undefined && new Date(filters.to).getTime() !== end.getTime())
		) {
			return null;
		}

		return {
			...filters,
			activity: filters.activity,
			named: Boolean(filters.named),
			from,
			to: end,
			after,
		};
	} catch {
		return null;
	}
};
