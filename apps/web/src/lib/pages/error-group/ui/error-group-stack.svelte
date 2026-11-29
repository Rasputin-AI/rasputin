<script lang="ts">
	import type { ErrorGroupDetailSchema, ErrorGroupStackSnippet } from '~core/data-types';
	import type { RuntimeExecutionState } from '~db/schemas';
	import { PlayBugSvg } from '~ui/lib/assets';
	import { Button, Tooltip } from '~ui/lib/components';
	import {
		canFetchErrorGroupStackSnippet,
		fetchRuntimeReplay,
		fetchStackSnippet,
		formatErrorGroupCallChainRows,
		formatErrorGroupStackFootnote,
		formatErrorGroupThrowSite,
	} from '../lib';
	import { ErrorGroupCallChain, ErrorGroupCodeSnippet, ErrorGroupThrowSite } from '.';
	import ErrorGroupReplay from './error-group-replay.svelte';

	interface Props {
		errorGroupId: string;
		stack: ErrorGroupDetailSchema['stack'];
	}

	let { errorGroupId, stack }: Props = $props();

	let snippet = $state.raw<ErrorGroupStackSnippet | null>(null);
	let snippetLoading = $state<boolean>(false);
	let runtimeState = $state.raw<RuntimeExecutionState | null>(null);
	let debugOpen = $state(false);

	const throwSite = $derived(stack ? formatErrorGroupThrowSite(stack) : null);
	const callChain = $derived(
		stack && stack.frames.length > 0
			? formatErrorGroupCallChainRows(stack.frames, stack.throw_frame_index)
			: [],
	);
	const footnote = $derived(stack ? formatErrorGroupStackFootnote(stack) : null);
	const shouldFetchSnippet = $derived(stack ? canFetchErrorGroupStackSnippet(stack) : false);

	$effect(() => {
		if (!stack || !shouldFetchSnippet) {
			snippet = null;
			snippetLoading = false;
			return;
		}

		const occurrenceId = stack.occurrence_id;
		const frameIndex = stack.throw_frame_index;
		let cancelled = false;

		snippet = null;
		snippetLoading = true;

		void fetchStackSnippet({ errorGroupId, occurrenceId, frameIndex }).then((response) => {
			if (cancelled) return;
			snippet = response.snippet;
			snippetLoading = false;
		});

		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		if (!stack) {
			runtimeState = null;
			debugOpen = false;
			return;
		}

		const occurrenceId = stack.occurrence_id;
		let cancelled = false;
		runtimeState = null;

		void fetchRuntimeReplay({ errorGroupId, occurrenceId }).then((response) => {
			if (cancelled) return;
			runtimeState = response.runtimeState;
		});

		return () => {
			cancelled = true;
		};
	});
</script>

{#if stack}
	<section class="space-y-3">
		<div class="flex items-center gap-2">
			<h2 class="text-sm font-medium text-foreground-default">Where did this happen</h2>
			<Tooltip content="The exact line that threw, and the call path that led there." />
			{#if runtimeState}
				<Button primary sm onclick={() => (debugOpen = true)}>
					{#snippet icon()}
						<PlayBugSvg />
					{/snippet}
					Debug
				</Button>
			{/if}
		</div>

		{#if throwSite}
			<ErrorGroupThrowSite {throwSite} />
		{/if}

		{#if shouldFetchSnippet}
			<ErrorGroupCodeSnippet {snippet} loading={snippetLoading} />
		{/if}

		{#if !runtimeState}
			<ErrorGroupCallChain rows={callChain} />
			{#if footnote}
				<p class="text-xs text-foreground-lighter">{footnote}</p>
			{/if}
		{/if}
	</section>
{/if}

{#if debugOpen && runtimeState && stack}
	<ErrorGroupReplay
		{errorGroupId}
		occurrenceId={stack.occurrence_id}
		{runtimeState}
		onClose={() => (debugOpen = false)}
	/>
{/if}
