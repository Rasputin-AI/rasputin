import { api } from '~api';
import { parseUnifiedDiff } from '~core/lib/parse-unified-diff';

export type InvestigationChanges = ReturnType<typeof createInvestigationChanges>;

export const createInvestigationChanges = (investigationId: string, initialPatch = '') => {
	let patch = $state(initialPatch);
	let revisionId = $state<string | null>(null);
	const state = $state({ ready: false, loading: false, error: null as string | null });
	let disposed = false;
	let loadVersion = 0;

	const latestFiles = $derived(parseUnifiedDiff(patch));
	const latestLines = $derived(
		latestFiles.flatMap((file) => file.hunks.flatMap((hunk) => hunk.lines)),
	);

	const files = $derived(
		latestFiles.map((file) => {
			const lines = file.hunks.flatMap((hunk) => hunk.lines);

			return {
				...file,
				additions: lines.filter((line) => line.kind === 'added').length,
				deletions: lines.filter((line) => line.kind === 'deleted').length,
			};
		}),
	);

	const additions = $derived(latestLines.filter((line) => line.kind === 'added').length);
	const deletions = $derived(latestLines.filter((line) => line.kind === 'deleted').length);

	const refresh = async () => {
		if (disposed) return;

		const version = ++loadVersion;
		state.loading = true;
		state.error = null;

		try {
			const { data, error } = await api.investigations({ investigationId }).changes.get();
			if (disposed || version !== loadVersion) return;

			if (error || !data) throw new Error(error?.value.message ?? 'Could not load the changes.');

			patch = data.payload.patch;
			revisionId = data.payload.revisionId;
		} catch (error) {
			if (!disposed && version === loadVersion) {
				state.error = error instanceof Error ? error.message : 'Could not load the changes.';
			}
		} finally {
			if (!disposed && version === loadVersion) {
				state.loading = false;
				state.ready = true;
			}
		}
	};

	const dispose = () => {
		disposed = true;
	};

	return {
		state,
		get files() {
			return files;
		},
		get hasChanges() {
			return latestFiles.length > 0;
		},
		get revisionId() {
			return revisionId;
		},
		get additions() {
			return additions;
		},
		get deletions() {
			return deletions;
		},
		refresh,
		dispose,
	};
};
