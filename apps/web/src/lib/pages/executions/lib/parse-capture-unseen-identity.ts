import { buildExecutionKey, type RecordableExecutionKind } from '~core/lib/execution-recording-key';
import type { Environment } from '~db/schemas/schema-primitives';

type CaptureUnseenIdentityInput = {
	environment: Environment;
	kind: RecordableExecutionKind;
	httpMethod: string;
	route: string;
	name: string;
};

type CaptureUnseenIdentityResult =
	| { ok: true; environment: Environment; executionKey: string }
	| {
			ok: false;
			routeError?: string;
			nameError?: string;
	  };

const httpRouteError = (route: string): string => {
	if (!route) return 'Route is required';
	if (route.includes('?') || route.includes('://')) {
		return 'Use the route template, not a full URL or query string';
	}
	return 'Route is too long';
};

export const parseCaptureUnseenIdentity = (
	input: CaptureUnseenIdentityInput,
): CaptureUnseenIdentityResult => {
	const executionKey =
		input.kind === 'http'
			? buildExecutionKey({ kind: 'http', httpMethod: input.httpMethod, route: input.route })
			: buildExecutionKey({ kind: input.kind, name: input.name });

	if (executionKey) {
		return { ok: true, environment: input.environment, executionKey };
	}

	if (input.kind === 'http') {
		return { ok: false, routeError: httpRouteError(input.route.trim()) };
	}

	return {
		ok: false,
		nameError: input.name.trim() ? 'Name is too long' : 'Name is required',
	};
};
