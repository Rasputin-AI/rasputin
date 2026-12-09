<script lang="ts">
	import type { ErrorGroupDetailSchema, ErrorGroupStackSnippet } from '~core/data-types';
	import { Tooltip } from '~ui/lib/components';
	import {
		canFetchErrorGroupStackSnippet,
		fetchStackSnippet,
		formatErrorGroupCallChainRows,
		formatErrorGroupStackFootnote,
		formatErrorGroupThrowSite,
	} from '../lib';
	import ErrorGroupCallChain from './error-group-call-chain.svelte';
	import ErrorGroupCodeSnippet from './error-group-code-snippet.svelte';
	import ErrorGroupThrowSite from './error-group-throw-site.svelte';

	interface Props {
		errorGroupId: string;
		stack: ErrorGroupDetailSchema['stack'];
		hasRuntimeReplay: boolean;
	}

	let { errorGroupId, stack, hasRuntimeReplay }: Props = $props();

	let snippet = $state.raw<ErrorGroupStackSnippet | null>(null);
	let snippetLoading = $state(false);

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
</script>

{#if stack}
	<section class="space-y-3">
		<div class="flex items-center gap-2">
			<h2 class="text-sm font-medium text-foreground-default">Where did this happen</h2>
			<Tooltip content="The exact line that threw, and the call path that led there." />
		</div>

		{#if throwSite}
			<ErrorGroupThrowSite {throwSite} />
		{/if}

		{#if shouldFetchSnippet}
			<ErrorGroupCodeSnippet {snippet} loading={snippetLoading} />
		{/if}

		{#if !hasRuntimeReplay}
			<ErrorGroupCallChain rows={callChain} />
			{#if footnote}
				<p class="text-xs text-foreground-lighter">{footnote}</p>
			{/if}
		{/if}
	</section>
{/if}
