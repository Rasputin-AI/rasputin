<script lang="ts">
	import { McpConsentPage } from '$lib/pages';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<McpConsentPage context={data.context} />
