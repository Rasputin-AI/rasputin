<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_OVERVIEW_SECTIONS } from '../lib';
	import {
		getDocsLinkPlatform,
		getDocsPath,
		getDocsServerPlatform,
		getDocsTrackSdkLabel,
	} from '../lib/docs-platform';

	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const serverPlatform = $derived(getDocsServerPlatform(page.url.pathname));
</script>

<section aria-labelledby={RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.id}>
	<h2
		id={RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.id}
		class="mb-4 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.label}
	</h2>
	<ol
		class="m-0 max-w-2xl list-decimal space-y-3 pl-5 leading-relaxed text-foreground-light sm:text-sm"
	>
		<li>
			<a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath(linkPlatform, 'runtimeRecorderSetup')}>Instrument your code</a
			>, so Rasputin can see your function calls.
		</li>
		<li>
			<a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath(linkPlatform, 'runtimeRecorderExecutions')}>Scope your executions</a
			>.
			{#if serverPlatform === 'node'}
				Wrap each request, job, cron run, or custom unit of work in
				<code class="font-mono text-[0.875em]">execution.createScope()</code>.
			{:else}
				{getDocsTrackSdkLabel(serverPlatform)} already does this for HTTP requests, so you only add
				jobs, cron runs, and custom work.
			{/if}
		</li>
	</ol>
</section>
