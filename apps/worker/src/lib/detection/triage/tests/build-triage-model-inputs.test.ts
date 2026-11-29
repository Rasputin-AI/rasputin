import { describe, expect, test } from 'bun:test';
import { buildTriageModelInputs } from '../build-triage-model-inputs';
import type { TriageWorkItem } from '../triage-types';

const contextId = 'context-id';

const workItem = (overrides: Partial<TriageWorkItem> = {}): TriageWorkItem => ({
	id: 'grp-new',
	organization_id: 'org-1',
	project_id: 'proj-1',
	fingerprint: 'fp-1',
	message: 'boom',
	culprit: 'src/x.ts:fn',
	occurrence_count: 47,
	first_seen_at: new Date('2026-07-31T14:10:00.000Z'),
	first_deploy_id: 'deploy-1',
	sample: { top_frames: ['x.ts:fn'], request_route: '/api/x' },
	...overrides,
});

describe('buildTriageModelInputs', () => {
	test('maps group fields used for noise vs valid triage', () => {
		const inputs = buildTriageModelInputs([workItem()], contextId);

		expect(inputs).toEqual([
			{
				group_id: 'grp-new',
				message: 'boom',
				culprit: 'src/x.ts:fn',
				top_frames: ['x.ts:fn'],
				request_route: '/api/x',
			},
		]);
	});

	test('uses empty frames and null route when sample is missing', () => {
		const inputs = buildTriageModelInputs([workItem({ sample: null })], contextId);

		expect(inputs[0]?.top_frames).toEqual([]);
		expect(inputs[0]?.request_route).toBeNull();
	});

	test('passes the full error message through to JEV', () => {
		const message = 'x'.repeat(12_000);
		const inputs = buildTriageModelInputs([workItem({ message })], contextId);

		expect(inputs[0]?.message).toBe(message);
	});
});
