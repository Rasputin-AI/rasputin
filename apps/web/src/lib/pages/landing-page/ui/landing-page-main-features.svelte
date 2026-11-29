<script lang="ts">
	import LandingPageDebuggingAgentVisual from './landing-page-debugging-agent-visual.svelte';
	import LandingPageErrorMonitoringVisual from './landing-page-error-monitoring-visual.svelte';
	import LandingPageMainFeatureCard from './landing-page-main-feature-card.svelte';
	import LandingPageRuntimeMetricsVisual from './landing-page-runtime-metrics-visual.svelte';
	import LandingPageRuntimeRecordingVisual from './landing-page-runtime-recording-visual.svelte';
	import LandingPageSectionHeader from './landing-page-section-header.svelte';
</script>

<section class="py-section md:py-16">
	<LandingPageSectionHeader
		eyebrow="Main features"
		title="See what ran, where time went, and what failed"
	/>

	<div class="mt-10 grid grid-cols-2 gap-6 px-8 sm:px-5 md:grid-cols-1">
		<LandingPageMainFeatureCard title="Runtime metrics">
			{#snippet visual()}
				<LandingPageRuntimeMetricsVisual />
			{/snippet}
			Track latency, call counts, and failures across routes, jobs, and functions.
		</LandingPageMainFeatureCard>

		<LandingPageMainFeatureCard title="Runtime recording">
			{#snippet visual()}
				<LandingPageRuntimeRecordingVisual />
			{/snippet}
			Inspect the calls, arguments, return values, and exceptions from a real execution. Capture
			failures automatically or record a run on demand.
		</LandingPageMainFeatureCard>

		<LandingPageMainFeatureCard title="Error monitoring">
			{#snippet visual()}
				<LandingPageErrorMonitoringVisual />
			{/snippet}
			See which errors are recurring, with related failures grouped into one issue.
		</LandingPageMainFeatureCard>

		<LandingPageMainFeatureCard title="Debugging agent">
			{#snippet visual()}
				<LandingPageDebuggingAgentVisual />
			{/snippet}
			Rasputin investigates errors in a sandbox using recorded evidence, deployed code, and connected
			tools then can propose a fix for review.
		</LandingPageMainFeatureCard>
	</div>
</section>
