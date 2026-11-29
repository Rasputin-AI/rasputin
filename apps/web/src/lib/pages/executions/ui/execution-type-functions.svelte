<script lang="ts">
	import type {
		ExecutionTypeDetail,
		FunctionListItem,
		FunctionListRange,
		FunctionListSort,
	} from '~core/data-types';
	import { fetchFunctions } from '../../functions/lib/fetch-functions';
	import FunctionDetailDrawer from '../../functions/ui/function-detail-drawer.svelte';
	import ExecutionTypeFunctionList from './execution-type-function-list.svelte';

	interface Props {
		projectId: string;
		detail: ExecutionTypeDetail;
		range: FunctionListRange;
		sort: FunctionListSort;
		to: string;
	}

	let { projectId, detail, range, sort, to }: Props = $props();

	let selected = $state<FunctionListItem | null>(null);
	let windowEnd = $state<string>();
	let windowStart = $state<string>();

	const listKey = $derived(
		JSON.stringify([projectId, detail.id, detail.environment, range, sort, to]),
	);

	const loadPage = async (cursor: string | undefined = undefined) => {
		const key = listKey;
		const payload = await fetchFunctions(projectId, {
			environment: detail.environment,
			range,
			sort,
			activity: 'observed',
			executionTypeId: detail.id,
			to,
			cursor,
		});

		if (key === listKey && !cursor) {
			windowEnd = new Date(payload.to).toISOString();
			windowStart = new Date(payload.from).toISOString();
		}

		return payload;
	};

	$effect(() => {
		listKey;
		selected = null;
	});
</script>

<ExecutionTypeFunctionList
	{loadPage}
	{listKey}
	{sort}
	kind={detail.kind}
	onSelect={(item) => (selected = item)}
/>

{#if selected}
	<FunctionDetailDrawer
		{projectId}
		item={selected}
		environment={detail.environment}
		{range}
		from={windowStart}
		to={windowEnd}
		executionTypeId={detail.id}
		onClose={() => (selected = null)}
	/>
{/if}
