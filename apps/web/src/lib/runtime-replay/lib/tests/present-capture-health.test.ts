import { describe, expect, test } from 'bun:test';
import { RUNTIME_EXECUTION_STATE_VERSION } from '~core/constants';
import type { RuntimeExecutionState } from '~db/schemas';
import { presentCaptureHealth } from '../present-capture-health';

const state = (overrides: Partial<RuntimeExecutionState> = {}): RuntimeExecutionState => ({
	version: RUNTIME_EXECUTION_STATE_VERSION,
	captureProfile: {
		source: 'automatic',
		functionBoundaries: 'full',
		functionValues: 'full',
		timings: 'full',
	},
	executionId: 'exec',
	startedAt: '2026-01-01T00:00:00.000Z',
	durationMs: 20,
	execution: { kind: 'http', request: { method: 'GET', route: '/checkout' } },
	functions: [],
	events: [],
	...overrides,
});

const health = (
	runtimeState: RuntimeExecutionState,
	source: Parameters<typeof presentCaptureHealth>[0]['source'] = { ready: true, reason: null },
) => presentCaptureHealth({ runtimeState, source });

describe('presentCaptureHealth', () => {
	test('full automatic capture stays available', () => {
		const loaded = health(state());
		expect(loaded.detailsUnavailable).toBe(false);
		expect(loaded.recording.map((facet) => facet.state)).toEqual([
			'available',
			'available',
			'available',
		]);
	});

	test('partial timings say some calls have no duration', () => {
		const presented = health(
			state({
				captureProfile: {
					source: 'automatic',
					functionBoundaries: 'full',
					functionValues: 'full',
					timings: 'partial',
				},
			}),
		);
		expect(presented.recording[2]).toMatchObject({
			label: 'Call timings',
			state: 'partial',
			detail: 'Some calls have no duration because they were not timed.',
		});
	});

	test('sampled recordings explain why some calls have no duration', () => {
		const presented = health(
			state({
				captureProfile: {
					source: 'automatic',
					functionBoundaries: 'full',
					functionValues: 'full',
					timings: 'partial',
				},
				durationSampling: { policy: 'progressive' },
			}),
		);
		expect(presented.recording[2]).toMatchObject({
			label: 'Call timings',
			state: 'partial',
			detail:
				'Some calls have no duration because they were not timed. Inactive adaptive times each function more often at first, then less often as that function is called more.',
		});
	});

	test('scope-only and missing values are recording facets, not a rewritten captured label', () => {
		const scopeOnly = health(
			state({
				captureProfile: {
					source: 'scope-only',
					functionBoundaries: 'none',
					functionValues: 'none',
					timings: 'none',
				},
			}),
		);
		expect(scopeOnly.recording[0]).toMatchObject({ label: 'Function calls', state: 'unavailable' });
		expect(scopeOnly.recording[1]).toMatchObject({ label: 'Runtime values', state: 'unavailable' });
		expect(scopeOnly.detailsUnavailable).toBe(true);
	});

	test('values-off and helpers-sparse capture reasons stay partial', () => {
		const degraded = health(
			state({
				captureProfile: {
					source: 'automatic',
					functionBoundaries: 'full',
					functionValues: 'none',
					timings: 'full',
				},
				capture: { completeness: 'partial', reason: 'values_off' },
			}),
		);
		expect(degraded.recording[1]).toMatchObject({
			label: 'Runtime values',
			state: 'unavailable',
			technical: 'functionValues:none',
		});
		expect(
			health(
				state({
					captureProfile: {
						source: 'automatic',
						functionBoundaries: 'partial',
						functionValues: 'full',
						timings: 'full',
					},
					capture: { completeness: 'partial', reason: 'helpers_sparse' },
				}),
			).recording[0],
		).toMatchObject({
			label: 'Function calls',
			state: 'partial',
			technical: 'functionBoundaries:partial',
		});
	});

	test('dropped events, memory pressure, and selective omit are partial recording', () => {
		expect(health(state({ truncated: { eventsDropped: 12 } })).recording[0]?.state).toBe('partial');
		expect(
			health(
				state({
					capture: {
						completeness: 'partial',
						reason: 'process_memory_budget',
						valuesDropped: 3,
						eventsDropped: 0,
					},
				}),
			).recording[1],
		).toMatchObject({
			state: 'partial',
			technical: 'process_memory_budget',
		});
		expect(
			health(
				state({
					captureProfile: {
						source: 'automatic',
						functionBoundaries: 'full',
						functionValues: 'selective',
						timings: 'full',
					},
				}),
			).recording[1]?.state,
		).toBe('partial');
	});

	test('open-cap and structural truncation stay honest in the technical reason', () => {
		expect(
			health(
				state({
					capture: { completeness: 'partial', reason: 'open_execution_budget' },
				}),
			).recording[1],
		).toMatchObject({
			state: 'partial',
			technical: 'open_execution_budget',
			detail: 'Some call values were omitted at capture time.',
		});
		expect(
			health(
				state({
					capture: { completeness: 'partial', reason: 'structural_events_truncated' },
				}),
			).recording[1]?.technical,
		).toBe('structural_events_truncated');
	});

	test('source failure is independent of selected function', () => {
		const presented = health(state(), { ready: true, reason: 'github_not_configured' });
		expect(presented.source.state).toBe('unavailable');
		expect(presented.source.detail).toContain('source provider');
		expect(presented.detailsUnavailable).toBe(true);

		const missingCommit = health(state(), { ready: true, reason: 'source_commit_not_found' });
		expect(missingCommit.source).toMatchObject({
			state: 'unavailable',
			technical: 'source_commit_not_found',
			detail: 'This Git commit is not in the connected repository.',
		});
	});

	test('in-flight source does not flash details unavailable', () => {
		const presented = health(state(), { ready: false, reason: null });
		expect(presented.loading).toBe(true);
		expect(presented.detailsUnavailable).toBe(false);
	});
});
