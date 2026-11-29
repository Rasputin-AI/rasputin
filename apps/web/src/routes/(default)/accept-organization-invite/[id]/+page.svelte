<script lang="ts">
	import { AcceptOrganizationInvite } from '$lib/pages';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<AcceptOrganizationInvite scenario={data.scenario} />
