import type { RuntimeReplayCallNode } from '~core/lib/runtime-replay';

export const replayFrameOutcomeLabel = (
	outcome: RuntimeReplayCallNode['outcome'],
): 'threw' | 'returned' | 'No completion recorded' => {
	if (outcome === 'throw') return 'threw';
	if (outcome === 'return') return 'returned';
	return 'No completion recorded';
};
