import { describe, expect, test } from 'bun:test';
import type { ResolutionState } from '~db/schemas';
import type { FixResolvedVia } from '~db/schemas/schema-primitives';
import {
	type GroupResolutionEvent,
	transitionGroupResolution,
} from './transition-group-resolution';

const now = new Date('2026-08-05T12:00:00.000Z');
const investigationId = 'inv-1';

const expectRejected = (current: ResolutionState, event: GroupResolutionEvent) => {
	expect(transitionGroupResolution(current, event, now)).toHaveProperty('rejected');
};

const deployAnchored = (via: FixResolvedVia): GroupResolutionEvent => ({
	type: 'fix_deployed',
	investigationId,
	deployId: 'deploy-1',
	via,
});

describe('transitionGroupResolution', () => {
	test('open → resolved on manual_resolve', () => {
		const result = transitionGroupResolution('open', { type: 'manual_resolve' }, now);
		expect(result).toEqual({
			next: 'resolved',
			fields: {
				resolutionState: 'resolved',
				resolvedByInvestigationId: null,
				resolvedInDeployId: null,
				resolvedVia: 'manual',
				resolvedAt: now,
				regressionArmedAt: now,
				regressedAt: null,
				regressedInDeployId: null,
			},
		});
	});

	test('open → resolved on silence', () => {
		const result = transitionGroupResolution('open', { type: 'silence' }, now);
		expect(result).toEqual({
			next: 'resolved',
			fields: {
				resolutionState: 'resolved',
				resolvedByInvestigationId: null,
				resolvedInDeployId: null,
				resolvedVia: 'silence',
				resolvedAt: now,
				regressionArmedAt: now,
				regressedAt: null,
				regressedInDeployId: null,
			},
		});
	});

	test('open → resolved on fix_deployed with deploy-anchored via', () => {
		for (const via of ['ancestry', 'marker', 'pr_ref'] satisfies FixResolvedVia[]) {
			const result = transitionGroupResolution('open', deployAnchored(via), now);
			expect(result).toEqual({
				next: 'resolved',
				fields: {
					resolutionState: 'resolved',
					resolvedByInvestigationId: investigationId,
					resolvedInDeployId: 'deploy-1',
					resolvedVia: via,
					resolvedAt: now,
					regressionArmedAt: null,
					regressedAt: null,
					regressedInDeployId: null,
				},
			});
		}
	});

	test('open → resolved on fix_deployed (remediation silence path)', () => {
		const result = transitionGroupResolution(
			'open',
			{
				type: 'fix_deployed',
				investigationId,
				deployId: null,
				via: 'silence',
			},
			now,
		);
		expect(result).toEqual({
			next: 'resolved',
			fields: {
				resolutionState: 'resolved',
				resolvedByInvestigationId: investigationId,
				resolvedInDeployId: null,
				resolvedVia: 'silence',
				resolvedAt: now,
				regressionArmedAt: now,
				regressedAt: null,
				regressedInDeployId: null,
			},
		});
	});

	test('open → resolved on fix_deployed (stale path)', () => {
		const result = transitionGroupResolution(
			'open',
			{
				type: 'fix_deployed',
				investigationId,
				deployId: null,
				via: 'stale',
			},
			now,
		);
		expect(result).toEqual({
			next: 'resolved',
			fields: {
				resolutionState: 'resolved',
				resolvedByInvestigationId: investigationId,
				resolvedInDeployId: null,
				resolvedVia: 'stale',
				resolvedAt: now,
				regressionArmedAt: now,
				regressedAt: null,
				regressedInDeployId: null,
			},
		});
	});

	test('deploy-anchored fix_deployed with a deploy id leaves regression unarmed', () => {
		const result = transitionGroupResolution(
			'open',
			{
				type: 'fix_deployed',
				investigationId,
				deployId: 'deploy-2',
				via: 'silence',
			},
			now,
		);
		expect(result).toEqual({
			next: 'resolved',
			fields: {
				resolutionState: 'resolved',
				resolvedByInvestigationId: investigationId,
				resolvedInDeployId: 'deploy-2',
				resolvedVia: 'silence',
				resolvedAt: now,
				regressionArmedAt: null,
				regressedAt: null,
				regressedInDeployId: null,
			},
		});
	});

	test('ignore from any non-ignored state', () => {
		for (const state of ['open', 'resolved'] satisfies ResolutionState[]) {
			const result = transitionGroupResolution(state, { type: 'ignore' }, now);
			expect(result).toEqual({
				next: 'ignored',
				fields: { resolutionState: 'ignored' },
			});
		}
	});

	test('rejects manual_resolve from terminal states', () => {
		expectRejected('resolved', { type: 'manual_resolve' });
		expectRejected('ignored', { type: 'manual_resolve' });
	});

	test('rejects silence from terminal states', () => {
		expectRejected('resolved', { type: 'silence' });
		expectRejected('ignored', { type: 'silence' });
	});

	test('rejects fix_deployed from ignored', () => {
		expectRejected('ignored', deployAnchored('marker'));
	});

	test('rejects ignore when already ignored', () => {
		expectRejected('ignored', { type: 'ignore' });
	});

	test('ancestry upgrades manual resolved_via on fix_deployed', () => {
		const result = transitionGroupResolution('resolved', deployAnchored('ancestry'), now, {
			resolvedVia: 'manual',
		});
		expect(result).toEqual({
			next: 'resolved',
			fields: {
				resolutionState: 'resolved',
				resolvedByInvestigationId: investigationId,
				resolvedInDeployId: 'deploy-1',
				resolvedVia: 'ancestry',
				resolvedAt: now,
				regressionArmedAt: null,
				regressedAt: null,
				regressedInDeployId: null,
			},
		});
	});

	test('silence is noop over ancestry resolved_via', () => {
		const result = transitionGroupResolution(
			'resolved',
			{
				type: 'fix_deployed',
				investigationId,
				deployId: null,
				via: 'silence',
			},
			now,
			{ resolvedVia: 'ancestry' },
		);
		expect(result).toHaveProperty('noop');
	});

	test('silence upgrades manual resolved_via on fix_deployed', () => {
		const result = transitionGroupResolution(
			'resolved',
			{
				type: 'fix_deployed',
				investigationId,
				deployId: 'deploy-2',
				via: 'silence',
			},
			now,
			{ resolvedVia: 'manual' },
		);
		expect(result).toEqual({
			next: 'resolved',
			fields: {
				resolutionState: 'resolved',
				resolvedByInvestigationId: investigationId,
				resolvedInDeployId: 'deploy-2',
				resolvedVia: 'silence',
				resolvedAt: now,
				regressionArmedAt: null,
				regressedAt: null,
				regressedInDeployId: null,
			},
		});
	});
});

describe('resolvedVia precedence', () => {
	const precedencePairs: [FixResolvedVia, FixResolvedVia][] = [
		['stale', 'silence'],
		['silence', 'pr_ref'],
		['pr_ref', 'marker'],
		['marker', 'ancestry'],
	];

	test('strict ordering among deploy-resolved paths', () => {
		for (const [lower, higher] of precedencePairs) {
			const upgrade = transitionGroupResolution('resolved', deployAnchored(higher), now, {
				resolvedVia: lower,
			});
			expect(upgrade).not.toHaveProperty('noop');

			const downgrade = transitionGroupResolution('resolved', deployAnchored(lower), now, {
				resolvedVia: higher,
			});
			expect(downgrade).toHaveProperty('noop');
		}
	});
});
