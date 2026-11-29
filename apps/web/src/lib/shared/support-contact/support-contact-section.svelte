<script lang="ts">
	import SupportEmailLink from './support-email-link.svelte';

	interface Props {
		id: string;
		heading?: string;
	}

	let { id, heading = 'Contact' }: Props = $props();
</script>

<section class="mb-12" aria-labelledby={id}>
	<h2 id={id} class="mb-2 scroll-mt-10 text-xl font-medium tracking-[-0.02em] sm:text-lg">
		{heading}
	</h2>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		If you have questions, email <SupportEmailLink />.
	</p>
</section>
