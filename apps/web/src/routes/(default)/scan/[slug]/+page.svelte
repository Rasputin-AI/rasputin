<script lang="ts">
	import { ScanPage } from '$lib/pages/scan';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<ScanPage scan={data.scan} />
