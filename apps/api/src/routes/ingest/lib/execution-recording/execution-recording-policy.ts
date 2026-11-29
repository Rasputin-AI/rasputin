import type { ExecutionRecorderSessionOverrides } from '~core/data-types';
import { isRecord } from '~utils/is-record';
import { clampSettingsOverrides } from './clamp-settings-overrides';

type ExecutionRecordingPolicyActivation = {
	execution_key: string;
	expires_at: string;
};

type ExecutionRecordingPolicySession = {
	id: string;
	execution_key: string;
	expires_at: string;
	requested_count: number;
	overrides: ExecutionRecorderSessionOverrides | null;
	status: string;
};

export type ExecutionRecordingPolicySnapshot = {
	revision: string;
	activations: ExecutionRecordingPolicyActivation[];
	sessions: ExecutionRecordingPolicySession[];
};

export type ExecutionRecordingPolicyLoad =
	| {
			kind: 'ready';
			source: 'hit' | 'miss';
			snapshot: ExecutionRecordingPolicySnapshot;
	  }
	| { kind: 'unavailable' };

const parseActivation = (value: unknown): ExecutionRecordingPolicyActivation | null => {
	if (!isRecord(value)) return null;
	if (typeof value.execution_key !== 'string' || value.execution_key.length === 0) return null;
	if (typeof value.expires_at !== 'string' || value.expires_at.length === 0) return null;
	return { execution_key: value.execution_key, expires_at: value.expires_at };
};

const parseOverrides = (value: unknown): ExecutionRecorderSessionOverrides | null | undefined => {
	if (value === null) return null;
	if (!isRecord(value)) return undefined;
	return clampSettingsOverrides(value);
};

const parseSession = (value: unknown): ExecutionRecordingPolicySession | null => {
	if (!isRecord(value)) return null;
	if (typeof value.id !== 'string' || value.id.length === 0) return null;
	if (typeof value.execution_key !== 'string' || value.execution_key.length === 0) return null;
	if (typeof value.expires_at !== 'string' || value.expires_at.length === 0) return null;
	if (typeof value.status !== 'string' || value.status.length === 0) return null;
	if (typeof value.requested_count !== 'number' || !Number.isFinite(value.requested_count)) {
		return null;
	}

	const requestedCount = Math.round(value.requested_count);
	if (requestedCount < 1) return null;

	const overrides = parseOverrides(value.overrides);
	if (overrides === undefined) return null;

	return {
		id: value.id,
		execution_key: value.execution_key,
		expires_at: value.expires_at,
		requested_count: requestedCount,
		overrides,
		status: value.status,
	};
};

export const parseExecutionRecordingPolicySnapshot = (
	raw: string,
): ExecutionRecordingPolicySnapshot | null => {
	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		return null;
	}

	if (!isRecord(value) || typeof value.revision !== 'string' || value.revision.length === 0) {
		return null;
	}

	if (!Array.isArray(value.activations) || !Array.isArray(value.sessions)) return null;

	const activations: ExecutionRecordingPolicyActivation[] = [];
	for (const entry of value.activations) {
		const parsed = parseActivation(entry);
		if (!parsed) return null;
		activations.push(parsed);
	}

	const sessions: ExecutionRecordingPolicySession[] = [];
	for (const entry of value.sessions) {
		const parsed = parseSession(entry);
		if (!parsed) return null;
		sessions.push(parsed);
	}

	return { revision: value.revision, activations, sessions };
};

export const filterEffectiveExecutionRecordingPolicy = (
	snapshot: ExecutionRecordingPolicySnapshot,
	now: Date,
): ExecutionRecordingPolicySnapshot => {
	const nowMs = now.getTime();
	return {
		revision: snapshot.revision,
		activations: snapshot.activations.filter((row) => Date.parse(row.expires_at) > nowMs),
		sessions: snapshot.sessions.filter(
			(row) => row.status === 'active' && Date.parse(row.expires_at) > nowMs,
		),
	};
};
