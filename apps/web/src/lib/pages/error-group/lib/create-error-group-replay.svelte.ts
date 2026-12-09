import type { ErrorGroupDetailSchema } from '~core/data-types/error-group-detail';
import type { RuntimeExecutionState } from '~db/schemas';
import { fetchRuntimeReplay } from './fetch-runtime-replay';

export const createErrorGroupReplay = (getGroup: () => ErrorGroupDetailSchema) => {
	const errorGroupId = $derived(getGroup().id);
	const occurrenceId = $derived(getGroup().stack?.occurrence_id);

    let runtimeState = $state.raw<RuntimeExecutionState | null>(null);
	let open = $state(false);

	$effect(() => {
		const groupId = errorGroupId;
		const id = occurrenceId;
		runtimeState = null;
		open = false;
		if (!id) return;

		let active = true;
		void fetchRuntimeReplay({ errorGroupId: groupId, occurrenceId: id }).then((response) => {
			if (active) runtimeState = response.runtimeState;
		});

		return () => {
			active = false;
		};
	});

	return {
		get runtimeState() {
			return runtimeState;
		},
		get open() {
			return open;
		},
		show: () => (open = true),
		close: () => (open = false),
	};
};
