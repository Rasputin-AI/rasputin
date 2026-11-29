<script lang="ts">
	import { WEB_APP_PAGE_HEAD } from '~core/constants';
	import { Head } from '~ui/lib/components';

	type OrgPageHeadKey = 'orgProjects' | 'orgIntegrations' | 'orgTeam' | 'orgUsage';

	type Props = {
		page: OrgPageHeadKey;
	};

	let { page }: Props = $props();

	const head = $derived(WEB_APP_PAGE_HEAD[page]);
</script>

<Head title={head.title} description={head.description} />
