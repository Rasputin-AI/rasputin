<script lang="ts">
	import type { PolicySection } from '../lib/legal-policy';
	import PolicySpans from './policy-spans.svelte';

	interface Props {
		sections: PolicySection[];
	}

	let { sections }: Props = $props();
</script>

<div class="space-y-12">
	{#each sections as section (section.id)}
		<section aria-labelledby={section.id}>
			<h2
				id={section.id}
				class="mb-3 scroll-mt-10 text-xl font-medium tracking-[-0.02em] text-foreground-default sm:text-lg"
			>
				{section.label}
			</h2>

			<div class="space-y-4">
				{#each section.blocks as block, index (`${section.id}-${index}`)}
					{#if block.type === 'h3'}
						<h3
							id={block.id}
							class="scroll-mt-10 pt-2 text-base font-medium text-foreground-default"
						>
							{block.label}
						</h3>
					{:else if block.type === 'p'}
						<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
							<PolicySpans spans={block.spans} />
						</p>
					{:else}
						<ul
							class="max-w-2xl list-disc space-y-2 pl-5 leading-relaxed text-foreground-light sm:text-sm"
						>
							{#each block.items as item, itemIndex (`${section.id}-${index}-${itemIndex}`)}
								<li>
									<PolicySpans spans={item} />
								</li>
							{/each}
						</ul>
					{/if}
				{/each}
			</div>
		</section>
	{/each}
</div>
