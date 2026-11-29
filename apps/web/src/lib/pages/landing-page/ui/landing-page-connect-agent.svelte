<script lang="ts">
	import LandingPageConnectAgentPanel from './landing-page-connect-agent-panel.svelte';
	import LandingPageSectionHeader from './landing-page-section-header.svelte';
</script>

<section class="py-section md:py-16">
	<LandingPageSectionHeader eyebrow="Power your agent" title="Give your agent runtime context">
		Connect Rasputin over MCP so your agent can inspect function metrics and recorded executions while
		it helps you debug.
	</LandingPageSectionHeader>

	<div class="mt-10 px-8 sm:px-5">
		<LandingPageConnectAgentPanel />
	</div>
</section>
