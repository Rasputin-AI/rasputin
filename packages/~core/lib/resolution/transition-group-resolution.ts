import type { ResolutionState } from '~db/schemas';
import type { FixResolvedVia, ResolvedVia } from '~db/schemas/schema-primitives';
import { resolvedViaStrictlyHigher } from './resolved-via-precedence';

export type GroupResolutionEvent =
	| { type: 'manual_resolve' }
	| { type: 'silence' }
	| {
			type: 'fix_deployed';
			investigationId: string | null;
			deployId: string | null;
			via: FixResolvedVia;
	  }
	| { type: 'ignore' };

type GroupResolutionContext = {
	resolvedVia?: ResolvedVia | null;
};

export type GroupResolutionTransitionFields = {
	resolutionState: ResolutionState;
	resolvedByInvestigationId?: string | null;
	resolvedInDeployId?: string | null;
	resolvedVia?: ResolvedVia | null;
	resolvedAt?: Date | null;
	regressionArmedAt?: Date | null;
	regressedAt?: Date | null;
	regressedInDeployId?: string | null;
};

export type GroupResolutionTransitionSuccess = {
	next: ResolutionState;
	fields: GroupResolutionTransitionFields;
};

export type GroupResolutionTransitionResult =
	| GroupResolutionTransitionSuccess
	| { rejected: string }
	| { noop: string };

export const isGroupResolutionTransitionSuccess = (
	result: GroupResolutionTransitionResult,
): result is GroupResolutionTransitionSuccess => 'next' in result;

const resolvedFields = (
	investigationId: string | null,
	deployId: string | null,
	via: ResolvedVia,
	resolvedAt: Date,
	regressionArmedAt: Date | null,
): GroupResolutionTransitionFields => ({
	resolutionState: 'resolved',
	resolvedByInvestigationId: investigationId,
	resolvedInDeployId: deployId,
	resolvedVia: via,
	resolvedAt,
	regressionArmedAt,
	regressedAt: null,
	regressedInDeployId: null,
});

export const transitionGroupResolution = (
	current: ResolutionState,
	event: GroupResolutionEvent,
	now = new Date(),
	context: GroupResolutionContext = {},
): GroupResolutionTransitionResult => {
	switch (event.type) {
		case 'manual_resolve': {
			if (current !== 'open') {
				return { rejected: `cannot manually resolve from resolution_state ${current}` };
			}

			return {
				next: 'resolved',
				fields: resolvedFields(null, null, 'manual', now, now),
			};
		}

		case 'silence': {
			if (current !== 'open') {
				return { rejected: `cannot silence-resolve from resolution_state ${current}` };
			}

			return {
				next: 'resolved',
				fields: resolvedFields(null, null, 'silence', now, now),
			};
		}

		case 'fix_deployed': {
			if (current === 'ignored') {
				return { rejected: `cannot deploy-fix resolve from resolution_state ${current}` };
			}

			if (current === 'resolved') {
				if (!resolvedViaStrictlyHigher(context.resolvedVia, event.via)) {
					return {
						noop: `resolved_via ${context.resolvedVia ?? 'null'} already at or above ${event.via}`,
					};
				}
			}

			const regressionArmedAt = event.deployId !== null ? null : now;

			return {
				next: 'resolved',
				fields: resolvedFields(
					event.investigationId,
					event.deployId,
					event.via,
					now,
					regressionArmedAt,
				),
			};
		}

		case 'ignore': {
			if (current === 'ignored') {
				return { rejected: 'group is already ignored' };
			}

			return {
				next: 'ignored',
				fields: { resolutionState: 'ignored' },
			};
		}
	}
};
