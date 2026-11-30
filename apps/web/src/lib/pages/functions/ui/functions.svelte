<script lang="ts">
	import { selectedEnvironment } from '$lib/shared/stores';
	import type { FunctionListItem, FunctionListRange, FunctionListSort } from '~core/data-types';
	import { Wrapper } from '~ui/lib/components';
	import { fetchFunctions } from '../lib/fetch-functions';
	import { resolveFunctionListSelection } from '../lib/function-list-selection';
	import FunctionInspector from './function-inspector.svelte';
	import FunctionList from './function-list.svelte';
	import FunctionListToolbar from './function-list-toolbar.svelte';

	interface Props {
		projectId: string;
	}

	let { projectId }: Props = $props();

	let range = $state<FunctionListRange>('24h');
	let sort = $state<FunctionListSort>('calls');
	let selected = $state<FunctionListItem | null>(null);
	let windowEnd = $state<string>();
	let windowStart = $state<string>();
	let search = $state('');
	let query = $state('');
	let hideAnonymous = $state(false);
	let loadedKey = $state<string | null>(null);
	let hasItems = $state(false);
	let selectionScope = $state('');

	const environment = $derived($selectedEnvironment);
	const filtered = $derived(query.length > 0 || hideAnonymous);

	const listKey = $derived(
		JSON.stringify([projectId, environment, range, sort, query, hideAnonymous]),
	);

	const listReady = $derived(loadedKey === listKey);

	const emptyTitle = $derived(
		!listReady
			? ''
			: hasItems
				? 'Select a function'
				: filtered
					? 'No functions match these filters'
					: 'No functions yet',
	);

	const emptyDescription = $derived(
		!listReady
			? ''
			: hasItems
				? 'Choose one from the list to inspect metrics and callers.'
				: filtered
					? 'Try another search or filter.'
					: 'Functions appear when they are observed in this period.',
	);

	const loadPage = async (cursor: string | undefined = undefined) => {
		const key = listKey;
		const payload = await fetchFunctions(projectId, {
			environment,
			range,
			sort,
			activity: 'observed',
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

	const onItemsChange = (items: FunctionListItem[]) => {
		loadedKey = listKey;
		hasItems = items.length > 0;
		selected = resolveFunctionListSelection(items, selected);
	};

	$effect(() => {
		const nextScope = `${projectId}:${environment}`;
		if (nextScope === selectionScope) return;
		if (selectionScope) {
			selected = null;
			loadedKey = null;
			hasItems = false;
		}
		selectionScope = nextScope;
	});

	$effect(() => {
		const nextQuery = search.trim();
		const timeout = setTimeout(() => {
			query = nextQuery;
		}, 300);
		return () => clearTimeout(timeout);
	});
</script>

<Wrapper flush class="overflow-hidden">
	<div class="flex h-full min-h-0 min-w-0 flex-1 flex-row">
		<section class="flex min-h-0 min-w-0 flex-[1.15] flex-col border-r border-border-default">
			<FunctionListToolbar bind:search bind:hideAnonymous bind:range bind:sort />
			<FunctionList
				{loadPage}
				{listKey}
				{sort}
				{filtered}
				{selected}
				onSelect={(item) => (selected = item)}
				{onItemsChange}
			/>
		</section>
		<section
			class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
			aria-label="Function inspector"
		>
			<div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
				<FunctionInspector
					{projectId}
					item={selected}
					{environment}
					{range}
					from={windowStart}
					to={windowEnd}
					{emptyTitle}
					{emptyDescription}
				/>
			</div>
		</section>
	</div>
</Wrapper>
