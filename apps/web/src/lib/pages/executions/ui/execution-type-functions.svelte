<script lang="ts">
	import type {
		ExecutionTypeDetail,
		FunctionListItem,
		FunctionListRange,
		FunctionListSort,
	} from '~core/data-types';
	import { fetchFunctions } from '../../functions/lib/fetch-functions';
	import FunctionDetailDrawer from '../../functions/ui/function-detail-drawer.svelte';
	import FunctionList from '../../functions/ui/function-list.svelte';
	import FunctionListToolbar from '../../functions/ui/function-list-toolbar.svelte';

	interface Props {
		projectId: string;
		detail: ExecutionTypeDetail;
	}

	let { projectId, detail }: Props = $props();

	let range = $state<FunctionListRange>('30d');
	let sort = $state<FunctionListSort>('calls');
	let selected = $state<FunctionListItem | null>(null);
	let windowEnd = $state<string>();
	let windowStart = $state<string>();
	let search = $state('');
	let query = $state('');
	let hideAnonymous = $state(false);
	let listScope = $state('');

	const filtered = $derived(query.length > 0 || hideAnonymous);

	const listKey = $derived(
		JSON.stringify([projectId, detail.id, detail.environment, range, sort, query, hideAnonymous]),
	);

	const loadPage = async (cursor: string | undefined = undefined) => {
		const key = listKey;
		const payload = await fetchFunctions(projectId, {
			environment: detail.environment,
			range,
			sort,
			activity: 'observed',
			executionTypeId: detail.id,
			q: query || undefined,
			named: hideAnonymous || undefined,
			cursor,
		});

		if (key === listKey && !cursor) {
			windowEnd = new Date(payload.to).toISOString();
			windowStart = new Date(payload.from).toISOString();
		}

		return payload;
	};

	$effect.pre(() => {
		const nextScope = listKey;
		if (nextScope === listScope) return;
		if (listScope) selected = null;
		listScope = nextScope;
	});

	$effect(() => {
		const nextQuery = search.trim();
		const timeout = setTimeout(() => {
			query = nextQuery;
		}, 300);
		return () => clearTimeout(timeout);
	});
</script>

<div class="pb-6">
	<FunctionListToolbar heading="section" bind:search bind:hideAnonymous bind:range bind:sort />
	<FunctionList
		unbounded
		{loadPage}
		{listKey}
		{sort}
		{filtered}
		{selected}
		onSelect={(item) => (selected = item)}
	/>
</div>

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
