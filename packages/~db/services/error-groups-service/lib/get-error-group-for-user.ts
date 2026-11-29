import { z } from 'zod';
import { TABLES } from '~core/constants';
import {
	buildErrorGroupUrl,
	buildInvestigationUrl,
	pickBestErrorGroupStack,
	readEnvironmentStats,
} from '~core/lib';
import { db } from '../../..';
import { stackFrameSchema } from '../../../schemas/occurrence-schema';
import type { Environment } from '../../../schemas/schema-primitives';

const occurrenceFramesSchema = z.array(stackFrameSchema);

// Enough recent samples to pick a resolved stack without loading every occurrence.
const STACK_CANDIDATE_LIMIT = 20;

export const getErrorGroupForUser = async (input: {
	userId: string;
	errorGroupId: string;
	environment: Environment;
}) => {
	const group = await db
		.selectFrom(TABLES.ErrorGroup)
		.innerJoin(TABLES.Project, 'project.id', 'error_groups.project_id')
		.select([
			'error_groups.id',
			'error_groups.project_id as projectId',
			'project.name as projectName',
			'error_groups.organization_id as organizationId',
			'error_groups.headline',
			'error_groups.message',
			'error_groups.error_type as errorType',
			'error_groups.culprit',
			'error_groups.classification',
			'error_groups.resolution_state as resolutionState',
			'error_groups.resolved_via as resolvedVia',
			'error_groups.regressed_at as regressedAt',
			'error_groups.environment_stats as environmentStats',
		])
		.where('error_groups.id', '=', input.errorGroupId)
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'error_groups.organization_id')
					.where('userId', '=', input.userId),
			),
		)
		.executeTakeFirst();

	if (!group) return { errorGroup: null };

	const stats = readEnvironmentStats(group.environmentStats, input.environment);
	if (!stats) return { errorGroup: null };

	const [occurrenceRows, latestInvestigation] = await Promise.all([
		db
			.selectFrom(TABLES.Occurrence)
			.select(['id', 'environment', 'release', 'resolution', 'occurred_at', 'stack_frames'])
			.where('error_group_id', '=', group.id)
			.where('environment', '=', input.environment)
			.orderBy('occurred_at', 'desc')
			.limit(STACK_CANDIDATE_LIMIT)
			.execute(),
		db
			.selectFrom(TABLES.Investigation)
			.select(['id', 'status', 'confidence', 'summary'])
			.where('error_group_id', '=', group.id)
			.orderBy('created_at', 'desc')
			.limit(1)
			.executeTakeFirst(),
	]);

	const stackOccurrences = occurrenceRows.flatMap((row) => {
		const frames = occurrenceFramesSchema.safeParse(row.stack_frames);
		if (!frames.success) return [];
		return [
			{
				id: row.id,
				environment: row.environment,
				release: row.release,
				resolution: row.resolution,
				occurred_at: row.occurred_at,
				stack_frames: frames.data,
			},
		];
	});

	const stack = pickBestErrorGroupStack(stackOccurrences, { regressedAt: group.regressedAt });

	return {
		errorGroup: {
			id: group.id,
			projectId: group.projectId,
			projectName: group.projectName,
			organizationId: group.organizationId,
			environment: input.environment,
			headline: group.headline,
			message: group.message,
			errorType: group.errorType,
			culprit: group.culprit,
			classification: group.classification,
			resolutionState: group.resolutionState,
			resolvedVia: group.resolvedVia,
			occurrenceCount: stats.count,
			firstSeenAt: stats.first_seen_at.toISOString(),
			lastSeenAt: stats.last_seen_at.toISOString(),
			url: buildErrorGroupUrl(group.projectId, group.id),
			latestInvestigation: latestInvestigation
				? {
						id: latestInvestigation.id,
						status: latestInvestigation.status,
						confidence: latestInvestigation.confidence,
						summary: latestInvestigation.summary,
						url: buildInvestigationUrl(latestInvestigation.id),
					}
				: null,
			stack: stack
				? {
						occurrenceId: stack.occurrence_id,
						release: stack.release,
						occurredAt: stack.occurred_at.toISOString(),
						resolution: stack.resolution,
						throwFrameIndex: stack.throw_frame_index,
						usedFallback: stack.used_fallback,
						frames: stack.frames,
					}
				: null,
		},
	};
};
