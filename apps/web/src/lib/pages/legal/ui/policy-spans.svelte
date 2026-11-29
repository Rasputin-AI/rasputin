<script lang="ts">
	import SupportEmailLink from '$lib/shared/support-contact/support-email-link.svelte';
	import type { PolicySpan } from '../lib/legal-policy';

	interface Props {
		spans: PolicySpan[];
	}

	let { spans }: Props = $props();
</script>

{#each spans as span, index (index)}
	{#if typeof span === 'string'}
		{span}
	{:else if span.type === 'email'}
		<SupportEmailLink />
	{:else if span.href.startsWith('http')}
		<a
			class="font-medium text-brand-link hover:underline"
			href={span.href}
			target="_blank"
			rel="noopener noreferrer"
		>
			{span.label}
		</a>
	{:else}
		<a class="font-medium text-brand-link hover:underline" href={span.href}>{span.label}</a>
	{/if}
{/each}
