import { randomUUID } from 'node:crypto';
import {
	DEFAULT_EXECUTION_RECORDING_COUNT,
	DEFAULT_EXECUTION_RECORDING_DURATION_MS,
	MAX_EXECUTION_RECORDING_COUNT,
	MAX_EXECUTION_RECORDING_DURATION_MS,
	MIN_EXECUTION_RECORDING_DURATION_MS,
	ROUTES,
} from '~core/constants';
import {
	buildExecutionKey,
	isRecordableExecutionKind,
	parseExecutionKey,
} from '~core/lib/execution-recording-key';
import { WEB_ORIGIN } from '~core/origin';
import { db } from '../../..';
import { isUniqueViolation } from '../../../helpers';
import type { Environment } from '../../../schemas/schema-primitives';
import { ExecutionTypes } from '../../execution-types-service/execution-types-service';
import { insertSession } from './insert-session';

export const createRecordingSession = async (input: {
	createdBy: string;
	projectId: string;
	organizationId: string;
	environment: Environment;
	executionKey: string;
	count?: number;
	durationMs?: number;
}) => {
	const parsed = parseExecutionKey(input.executionKey.trim());
	if (!parsed || !isRecordableExecutionKind(parsed.kind)) {
		return { session: null, reason: 'invalid_execution_key' as const };
	}

	const executionKey = buildExecutionKey({
		kind: parsed.kind,
		httpMethod: parsed.http_method ?? undefined,
		route: parsed.route ?? undefined,
		name: parsed.name ?? undefined,
	});

	const canonical = executionKey ? parseExecutionKey(executionKey) : undefined;
	if (!executionKey || !canonical) {
		return { session: null, reason: 'invalid_execution_key' as const };
	}

	const count = Math.min(
		MAX_EXECUTION_RECORDING_COUNT,
		Math.max(1, input.count ?? DEFAULT_EXECUTION_RECORDING_COUNT),
	);

	const durationMs = Math.min(
		MAX_EXECUTION_RECORDING_DURATION_MS,
		Math.max(
			MIN_EXECUTION_RECORDING_DURATION_MS,
			input.durationMs ?? DEFAULT_EXECUTION_RECORDING_DURATION_MS,
		),
	);

	const now = new Date();
	const expiresAt = new Date(now.getTime() + durationMs);
	const sessionId = randomUUID();

	try {
		const created = await db.transaction().execute(async (trx) => {
			const typeId = await ExecutionTypes.ensure(trx, {
				projectId: input.projectId,
				organizationId: input.organizationId,
				environment: input.environment,
				executionKey,
				parsed: canonical,
			});

			const inserted = await insertSession(trx, {
				sessionId,
				projectId: input.projectId,
				organizationId: input.organizationId,
				environment: input.environment,
				executionKey,
				requestedCount: count,
				expiresAt,
				overrides: null,
				createdBy: input.createdBy,
				now,
			});

			if (!inserted) return { ok: false as const };
			return { ok: true as const, typeId };
		});

		if (!created.ok) return { session: null, reason: 'quota_exceeded' as const };

		const executionTypeId = created.typeId;

		return {
			session: {
				id: sessionId,
				executionTypeId,
				executionKey,
				environment: input.environment,
				status: 'active' as const,
				requestedCount: count,
				expiresAt: expiresAt.toISOString(),
				url: `${WEB_ORIGIN}${ROUTES.web.dashboard.projectExecutionType(input.projectId, executionTypeId)}`,
			},
			reason: null,
		};
	} catch (error) {
		if (isUniqueViolation(error)) return { session: null, reason: 'conflict' as const };
		throw error;
	}
};
