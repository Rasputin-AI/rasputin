import { beforeEach, describe, expect, mock, test } from 'bun:test';
import type { GroupOccurrenceSample, UntriagedGroup } from '../triage-types';

const findUntriagedGroups = mock(async (): Promise<UntriagedGroup[]> => []);
const sampleOccurrenceForGroup = mock(
	async (_errorGroupId: string, _contextId: string): Promise<GroupOccurrenceSample | null> => null,
);

mock.module('../find-untriaged-groups', () => ({
	findUntriagedGroups,
}));
mock.module('../sample-occurrence', () => ({
	sampleOccurrenceForGroup,
}));

const { loadTriageWork } = await import('../load-triage-work');

const contextId = 'test-ctx';

const untriagedGroup = (id: string): UntriagedGroup => ({
	id,
	organization_id: 'org-1',
	project_id: 'proj-1',
	fingerprint: `fp-${id}`,
	message: 'boom',
	culprit: 'src/x.ts:fn',
	occurrence_count: 12,
	first_seen_at: new Date('2026-07-31T12:00:00.000Z'),
	first_deploy_id: 'deploy-1',
});

describe('loadTriageWork', () => {
	beforeEach(() => {
		findUntriagedGroups.mockClear();
		sampleOccurrenceForGroup.mockClear();
		findUntriagedGroups.mockResolvedValue([]);
		sampleOccurrenceForGroup.mockResolvedValue(null);
	});

	test('returns empty when the seed group is missing or the project has no untriaged groups', async () => {
		const work = await loadTriageWork('grp-new', contextId);
		expect(work).toEqual([]);
		expect(sampleOccurrenceForGroup).not.toHaveBeenCalled();
	});

	test('loads a sample for each untriaged group in the project', async () => {
		findUntriagedGroups.mockResolvedValue([untriagedGroup('grp-a'), untriagedGroup('grp-b')]);
		sampleOccurrenceForGroup.mockImplementation(
			async (errorGroupId: string, _contextId: string) => ({
				top_frames: [`${errorGroupId}.ts:fn`],
				request_route: `/${errorGroupId}`,
			}),
		);

		const work = await loadTriageWork('grp-a', contextId);

		expect(findUntriagedGroups).toHaveBeenCalledWith('grp-a', contextId);
		expect(sampleOccurrenceForGroup).toHaveBeenCalledWith('grp-a', contextId);
		expect(sampleOccurrenceForGroup).toHaveBeenCalledWith('grp-b', contextId);
		expect(work).toEqual([
			{
				...untriagedGroup('grp-a'),
				sample: { top_frames: ['grp-a.ts:fn'], request_route: '/grp-a' },
			},
			{
				...untriagedGroup('grp-b'),
				sample: { top_frames: ['grp-b.ts:fn'], request_route: '/grp-b' },
			},
		]);
	});
});
