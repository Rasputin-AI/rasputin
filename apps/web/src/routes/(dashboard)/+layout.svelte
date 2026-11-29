<script lang="ts">
	import { type Snippet } from 'svelte';
	import { DashboardLayout } from '$lib/layouts';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<DashboardLayout>
	{@render children()}
</DashboardLayout>
