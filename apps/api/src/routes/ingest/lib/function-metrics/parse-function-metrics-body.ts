import { gunzipSync } from 'node:zlib';
import { FUNCTION_METRICS_MAX_DECODED_BYTES } from '~core/constants';
import { isRecord } from '~utils/is-record';

export type ParsedFunctionMetricsBody =
	| { ok: true; decodedBytes: Uint8Array }
	| { ok: false; message: string };

const tooLarge: ParsedFunctionMetricsBody = {
	ok: false,
	message: 'function metrics body too large',
};

export const isParsedFunctionMetricsBody = (body: unknown): body is ParsedFunctionMetricsBody => {
	if (!isRecord(body) || typeof body.ok !== 'boolean') return false;
	if (body.ok) return body.decodedBytes instanceof Uint8Array;
	return typeof body.message === 'string';
};

export const parseFunctionMetricsBody = async (
	request: Request,
): Promise<ParsedFunctionMetricsBody> => {
	const raw = new Uint8Array(await request.arrayBuffer());
	if (raw.byteLength > FUNCTION_METRICS_MAX_DECODED_BYTES) return tooLarge;

	let decoded = raw;
	if (request.headers.get('content-encoding') === 'gzip') {
		try {
			decoded = new Uint8Array(
				gunzipSync(raw, { maxOutputLength: FUNCTION_METRICS_MAX_DECODED_BYTES }),
			);
		} catch (error) {
			if (error instanceof RangeError) return tooLarge;
			return { ok: false, message: 'invalid gzip body' };
		}
	}

	if (decoded.byteLength > FUNCTION_METRICS_MAX_DECODED_BYTES) return tooLarge;
	return { ok: true, decodedBytes: decoded };
};
