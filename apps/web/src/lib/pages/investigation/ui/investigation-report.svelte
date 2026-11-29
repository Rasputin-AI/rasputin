<script lang="ts">
	import { onMount } from 'svelte';
	import type { InvestigationResult } from '~db/schemas';
	import { ChevronRightSvg, SearchSparkleSvg } from '~ui/lib/assets';
	import { prefersReducedMotion } from '../lib/investigation-motion';
	import {
		investigationReportChunkCount,
		visibleInvestigationSections,
	} from '../lib/visible-investigation-report';
	import InvestigationMarkdown from './investigation-markdown.svelte';

	interface Props {
		result: InvestigationResult;
		animate?: boolean;
	}

	let { result, animate = false }: Props = $props();

	const source = $derived(
		[
			{ title: 'What went wrong', text: result.diagnosis.summary },
			{ title: 'Why we think this', text: result.diagnosis.mechanism },
			{ title: 'What to do', text: result.remediation.summary },
		].filter((section) => section.text),
	);
	const streaming = $derived(animate && !prefersReducedMotion());
	const totalChunks = $derived(investigationReportChunkCount(source));
	let chunks = $state(0);
	const sections = $derived(streaming ? visibleInvestigationSections(source, chunks) : source);
	const finished = $derived(!streaming || chunks >= totalChunks);

	onMount(() => {
		if (!streaming || totalChunks === 0) return;

		const id = setInterval(() => {
			if (chunks >= totalChunks) {
				clearInterval(id);
				return;
			}
			chunks += 1;
		}, 16);

		return () => clearInterval(id);
	});
</script>

<article class="space-y-5 pt-6" aria-label="Initial investigation report">
	<header class="flex items-center gap-2.5 border-b border-border-default pb-3">
		<span
			class="flex size-8 items-center justify-center rounded-md bg-pill-neutral-bg text-pill-neutral-fg"
			aria-hidden="true"
		>
			<SearchSparkleSvg class="size-4" />
		</span>
		<h2 class="text-sm font-medium text-foreground-default">Initial investigation report</h2>
	</header>

	{#each sections as section (section.title)}
		<section class="space-y-2">
			<h3 class="text-xs font-medium text-foreground-default">{section.title}</h3>
			<InvestigationMarkdown text={section.text} />
		</section>
	{/each}

	{#if finished && result.diagnosis.evidence.length}
		<details class="group text-xs text-foreground-lighter">
			<summary class="flex cursor-pointer items-center gap-2 hover:text-foreground-light">
				Evidence · {result.diagnosis.evidence.length}
				<ChevronRightSvg class="size-3 transition-transform group-open:rotate-90" />
			</summary>
			<ul class="mt-3 space-y-3 border-l border-border-default pl-4">
				{#each result.diagnosis.evidence as evidence (evidence.reference)}
					<li class="space-y-1">
						<p class="flex flex-wrap items-center gap-2">
							<span class="capitalize">{evidence.type}</span>
							<code class="wrap-anywhere text-foreground-light">{evidence.reference}</code>
						</p>
						<InvestigationMarkdown text={evidence.description} size="xs" />
					</li>
				{/each}
			</ul>
		</details>
	{/if}

	{#if finished && result.diagnosis.unresolved.length}
		<section class="space-y-3">
			<h3 class="text-xs font-medium text-foreground-default">Still unresolved</h3>
			{#each result.diagnosis.unresolved as unresolved (unresolved.question)}
				<div class="space-y-1 border-l-2 border-pill-warning-border pl-3">
					<InvestigationMarkdown text={unresolved.question} />
					<p class="text-xs leading-5 text-foreground-lighter">
						Missing: {unresolved.missing_fact}
					</p>
				</div>
			{/each}
		</section>
	{/if}
</article>
