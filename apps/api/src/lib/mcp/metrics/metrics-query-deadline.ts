import { MCP_METRICS_QUERY_TIMEOUT_MS } from '~core/constants';

export class MetricsQueryTimeout extends Error {
	constructor() {
		super(`Query exceeded ${MCP_METRICS_QUERY_TIMEOUT_MS / 1000}s.`);
		this.name = 'MetricsQueryTimeout';
	}
}

export const createMetricsQueryDeadline = (timeoutMs: number, now: () => number = Date.now) => {
	const deadline = now() + timeoutMs;

	return {
		remainingMs() {
			const remaining = deadline - now();
			if (remaining <= 0) throw new MetricsQueryTimeout();
			return Math.max(1, Math.ceil(remaining));
		},
	};
};
