import type { RuntimeReplayCallNode } from './build-runtime-replay-tree';

export const replayCallIsInferred = (node: RuntimeReplayCallNode): boolean =>
	node.provenance === 'inferred' ||
	node.provenance === 'inferred-ambiguous' ||
	node.provenance === 'unlinked';

export const replayCallHonestyNote = (node: RuntimeReplayCallNode): string | null => {
	const inferred = replayCallIsInferred(node);
	if (inferred && node.capturedAt === 'throw') {
		if (node.provenance === 'inferred-ambiguous') {
			return 'Inferred (ambiguous), reconstructed at throw time';
		}
		if (node.provenance === 'unlinked') return 'Unlinked, reconstructed at throw time';
		return 'Inferred, reconstructed at throw time';
	}
	if (inferred) {
		if (node.provenance === 'inferred-ambiguous') return 'Inferred (ambiguous)';
		if (node.provenance === 'unlinked') return 'Unlinked';
		return 'Inferred';
	}
	if (node.capturedAt === 'throw') return 'Arguments captured at throw time';
	return null;
};
