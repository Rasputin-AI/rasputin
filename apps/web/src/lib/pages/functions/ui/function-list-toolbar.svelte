<script lang="ts">
	import type { FunctionListRange, FunctionListSort } from '~core/data-types';
	import { CheckSvg, SearchSvg } from '~ui/lib/assets';
	import { Button, Dropdown, Input } from '~ui/lib/components';
	import { FUNCTION_RANGE_OPTIONS } from '../lib/function-range-options';

	interface Props {
		search: string;
		hideAnonymous: boolean;
		range: FunctionListRange;
		sort: FunctionListSort;
		heading?: 'page' | 'section';
	}

	let {
		search = $bindable(''),
		hideAnonymous = $bindable(false),
		range = $bindable<FunctionListRange>('30d'),
		sort = $bindable<FunctionListSort>('calls'),
		heading = 'page',
	}: Props = $props();

	const sortOptions = [
		{ value: 'calls', label: 'Most calls' },
		{ value: 'average', label: 'Highest average' },
		{ value: 'failure', label: 'Highest failure rate' },
	];
</script>

<div
	class={[
		'shrink-0 border-b border-border-default px-6 pb-4',
		heading === 'section' ? 'pt-0' : 'pt-6',
	]}
>
	{#if heading === 'section'}
		<h2 class="text-base font-medium">Functions</h2>
	{:else}
		<h1 class="text-2xl font-medium tracking-tight">Functions</h1>
	{/if}
	<div class={['mt-4 flex items-center gap-2', heading === 'section' && 'max-w-360']}>
		<div class="min-w-0 flex-1">
			<Input
				sm
				placeholder="Search name or source path"
				prefix={SearchSvg}
				bind:value={search}
				maxlength={200}
			/>
		</div>
		<Button
			sm
			aria-pressed={hideAnonymous}
			class="shrink-0 whitespace-nowrap {hideAnonymous
				? 'border-border-strong bg-background-surface-200'
				: ''}"
			onclick={() => (hideAnonymous = !hideAnonymous)}
		>
			<span
				aria-hidden="true"
				class={[
					'flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border',
					hideAnonymous
						? 'border-brand-400 bg-brand-500 text-white'
						: 'border-border-strong bg-background-control text-transparent',
				]}
			>
				<CheckSvg class="size-2.5" />
			</span>
			Hide anonymous
		</Button>
		<div class="w-56 shrink-0">
			<Dropdown sm prefix="Time range" options={FUNCTION_RANGE_OPTIONS} bind:value={range} />
		</div>
		<div class="w-52 shrink-0">
			<Dropdown sm prefix="Sort by" options={sortOptions} bind:value={sort} />
		</div>
	</div>
</div>
