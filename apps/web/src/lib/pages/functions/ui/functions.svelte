<script lang="ts">
	import { selectedEnvironment } from '$lib/shared/stores';
	import type {
		FunctionListActivity,
		FunctionListItem,
		FunctionListRange,
		FunctionListSort,
	} from '~core/data-types';
	import { SearchSvg } from '~ui/lib/assets';
	import { Dropdown, Input, Wrapper } from '~ui/lib/components';
	import { fetchFunctions } from '../lib/fetch-functions';
	import { FUNCTION_RANGE_OPTIONS } from '../lib/function-range-options';
	import FunctionDetailDrawer from './function-detail-drawer.svelte';
	import FunctionList from './function-list.svelte';

	interface Props {
		projectId: string;
	}

	let { projectId }: Props = $props();

	let range = $state<FunctionListRange>('24h');
	let sort = $state<FunctionListSort>('calls');
	let selected = $state<FunctionListItem | null>(null);
	let windowEnd = $state<string>();
	let windowStart = $state<string>();
	let activity = $state<FunctionListActivity>('all');
	let search = $state('');
	let query = $state('');

	const environment = $derived($selectedEnvironment);

	const activityOptions = [
		{ value: 'all', label: 'All functions' },
		{ value: 'observed', label: 'With observations' },
		{ value: 'unobserved', label: 'No observations' },
	];

	const sortOptions = [
		{ value: 'calls', label: 'Most calls' },
		{ value: 'average', label: 'Highest average' },
	];

	const listKey = $derived(JSON.stringify([projectId, environment, range, sort, activity, query]));

	const loadPage = async (cursor: string | undefined = undefined) => {
		const key = listKey;
		const payload = await fetchFunctions(projectId, {
			environment,
			range,
			sort,
			activity,
			q: query || undefined,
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

	$effect(() => {
		const nextQuery = search.trim();

		const timeout = setTimeout(() => {
			query = nextQuery;
		}, 300);

		return () => clearTimeout(timeout);
	});
</script>

<Wrapper class="no-scrollbar flex h-full min-h-0 flex-col overflow-hidden px-4 pt-12 pb-6 sm:px-2">
	<div class="mx-auto flex h-full min-h-0 w-full max-w-300 flex-col">
		<div class="shrink-0">
			<h1 class="mb-6 text-2xl font-medium tracking-tight">Functions</h1>

			<div class="mb-4 flex flex-wrap items-end gap-3">
				<div class="w-full max-w-72">
					<Input sm label="Search" placeholder="Function name or source path" prefix={SearchSvg} bind:value={search} maxlength={200} />
				</div>
				<div class="w-36"><Dropdown sm label="Time range" options={FUNCTION_RANGE_OPTIONS} bind:value={range} /></div>
				<div class="w-40"><Dropdown sm label="Sort by" options={sortOptions} bind:value={sort} /></div>
				<div class="w-44"><Dropdown sm label="Activity" options={activityOptions} bind:value={activity} /></div>
			</div>
		</div>
		<FunctionList {loadPage} {listKey} {sort} filtered={query.length > 0 || activity !== 'all'} onSelect={(item) => selected = item} />
	</div>
</Wrapper>

{#if selected}
	<FunctionDetailDrawer {projectId} item={selected} {environment} {range} from={windowStart} to={windowEnd} onClose={() => selected = null} />
{/if}
