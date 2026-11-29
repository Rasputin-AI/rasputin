<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		active: boolean;
		children: Snippet;
		class?: string;
	}

	let { active, children, class: className = '' }: Props = $props();
</script>

<div role="tabpanel" hidden={!active} class={className}>
	{@render children()}
</div>
