import { describe, expect, test } from 'bun:test';
import { gzipSync } from 'node:zlib';
import { FUNCTION_METRICS_MAX_DECODED_BYTES } from '~core/constants/function-metrics';
import { parseFunctionMetricsBody } from './parse-function-metrics-body';

const jsonBytes = new TextEncoder().encode('{"schema_version":1}');

describe('parseFunctionMetricsBody', () => {
	test('returns decoded JSON bytes', async () => {
		const parsed = await parseFunctionMetricsBody(
			new Request('http://localhost/ingest/functionMetrics', {
				method: 'POST',
				body: jsonBytes,
			}),
		);

		expect(parsed).toEqual({ ok: true, decodedBytes: jsonBytes });
	});

	test('gunzips a gzip body and keeps the decoded bytes', async () => {
		const parsed = await parseFunctionMetricsBody(
			new Request('http://localhost/ingest/functionMetrics', {
				method: 'POST',
				headers: { 'content-encoding': 'gzip' },
				body: new Uint8Array(gzipSync(jsonBytes)),
			}),
		);

		expect(parsed).toEqual({ ok: true, decodedBytes: jsonBytes });
	});

	test('rejects a compressed body larger than the decoded cap', async () => {
		const parsed = await parseFunctionMetricsBody(
			new Request('http://localhost/ingest/functionMetrics', {
				method: 'POST',
				headers: { 'content-encoding': 'gzip' },
				body: new Uint8Array(FUNCTION_METRICS_MAX_DECODED_BYTES + 1),
			}),
		);

		expect(parsed).toEqual({ ok: false, message: 'function metrics body too large' });
	});

	test('rejects gzip whose decoded size exceeds the cap', async () => {
		const inflated = new Uint8Array(FUNCTION_METRICS_MAX_DECODED_BYTES + 1);
		inflated.fill(0x61);
		const parsed = await parseFunctionMetricsBody(
			new Request('http://localhost/ingest/functionMetrics', {
				method: 'POST',
				headers: { 'content-encoding': 'gzip' },
				body: new Uint8Array(gzipSync(inflated)),
			}),
		);

		expect(parsed).toEqual({ ok: false, message: 'function metrics body too large' });
	});

	test('rejects invalid gzip', async () => {
		const parsed = await parseFunctionMetricsBody(
			new Request('http://localhost/ingest/functionMetrics', {
				method: 'POST',
				headers: { 'content-encoding': 'gzip' },
				body: jsonBytes,
			}),
		);

		expect(parsed).toEqual({ ok: false, message: 'invalid gzip body' });
	});
});
