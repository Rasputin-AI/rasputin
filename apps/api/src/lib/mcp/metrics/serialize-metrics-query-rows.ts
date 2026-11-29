import { MCP_METRICS_QUERY_MAX_BYTES, MCP_METRICS_QUERY_MAX_ROWS } from '~core/constants';
import { isRecord } from '~utils/is-record';

type SerializedMetricsQueryRows = {
	rows: Record<string, unknown>[];
	truncated: boolean;
	reason: 'too_large' | null;
	error: string | null;
};

const omittedHistogram = '[omitted; use percentile_ms]';

const tooLarge = (rows: Record<string, unknown>[]): SerializedMetricsQueryRows => ({
	rows,
	truncated: true,
	reason: 'too_large',
	error: `Result exceeded ${MCP_METRICS_QUERY_MAX_BYTES} bytes. Narrow the SELECT list or add LIMIT.`,
});

const cloneValue = (key: string, value: unknown): unknown => {
	if (key.toLowerCase() === 'duration_histogram') return omittedHistogram;
	if (typeof value === 'bigint') return value.toString();
	if (Array.isArray(value)) return value.map((item) => cloneValue('', item));
	if (isRecord(value)) {
		const out: Record<string, unknown> = {};
		for (const [childKey, child] of Object.entries(value)) {
			out[childKey] = cloneValue(childKey, child);
		}
		return out;
	}
	return value;
};

const valueTooLarge = (value: unknown): boolean => {
	if (typeof value === 'string') {
		return Buffer.byteLength(value, 'utf8') > MCP_METRICS_QUERY_MAX_BYTES;
	}
	if (Array.isArray(value)) return value.some(valueTooLarge);
	if (isRecord(value)) return Object.values(value).some(valueTooLarge);
	return false;
};

const cloneRow = (row: object) => {
	const value = cloneValue('', row);
	return isRecord(value) ? value : {};
};

export const serializeMetricsQueryRows = (rows: object[]): SerializedMetricsQueryRows => {
	const out: Record<string, unknown>[] = [];
	let bytes = 2;

	for (const row of rows) {
		if (out.length >= MCP_METRICS_QUERY_MAX_ROWS) {
			return { rows: out, truncated: true, reason: null, error: null };
		}

		const value = cloneRow(row);
		if (valueTooLarge(value)) return tooLarge(out);

		const json = JSON.stringify(value);
		const rowBytes = Buffer.byteLength(json, 'utf8');
		const separator = out.length === 0 ? 0 : 1;
		if (bytes + separator + rowBytes > MCP_METRICS_QUERY_MAX_BYTES) {
			return tooLarge(out);
		}

		bytes += separator + rowBytes;
		out.push(value);
	}

	return { rows: out, truncated: false, reason: null, error: null };
};

export const collectSizedMetricsQueryRows = async (
	pull: () => Promise<{ payload: unknown } | undefined>,
): Promise<SerializedMetricsQueryRows> => {
	const collected: object[] = [];

	for (;;) {
		const row = await pull();
		if (!row) break;

		if (collected.length >= MCP_METRICS_QUERY_MAX_ROWS) {
			return { ...serializeMetricsQueryRows(collected), truncated: true };
		}

		if (row.payload === null || !isRecord(row.payload)) {
			return tooLarge(serializeMetricsQueryRows(collected).rows);
		}

		collected.push(row.payload);
		const serialized = serializeMetricsQueryRows(collected);
		if (serialized.reason === 'too_large') return serialized;
	}

	return serializeMetricsQueryRows(collected);
};
