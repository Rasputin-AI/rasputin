<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_OVERVIEW_SECTIONS } from '../lib';
	import { getDocsLinkPlatform, getDocsPath, getDocsServerPlatform } from '../lib/docs-platform';

	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const serverPlatform = $derived(getDocsServerPlatform(page.url.pathname));
</script>

<section class="mb-12" aria-labelledby={RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.id}>
	<h2
		id={RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">Two steps.</p>
	<div class="flex flex-col gap-4">
		<div class="py-1">
			<p class="mb-1 font-medium">1. Instrument functions</p>
			<p class="m-0 text-sm leading-relaxed text-foreground-light">
				Enable auto-instrumentation, or mark functions with
				<code class="font-mono text-[0.875em]">execution.trace()</code>. In production, run
				<code class="font-mono text-[0.875em]">rasputin-instrument</code> on compiled output.
			</p>
		</div>
		<div class="pt-1">
			<p class="mb-1 font-medium">2. Scope an execution</p>
			{#if serverPlatform === 'elysia'}
				<p class="m-0 text-sm leading-relaxed text-foreground-light">
					Elysia scopes each HTTP request for you. Wrap every other entrypoint with
					<code class="font-mono text-[0.875em]">execution.createScope()</code>.
				</p>
			{:else if serverPlatform === 'express'}
				<p class="m-0 text-sm leading-relaxed text-foreground-light">
					Express scopes each HTTP request for you. Wrap every other entrypoint with
					<code class="font-mono text-[0.875em]">execution.createScope()</code>.
				</p>
			{:else if serverPlatform === 'fastify'}
				<p class="m-0 text-sm leading-relaxed text-foreground-light">
					Fastify scopes each HTTP request for you. Wrap every other entrypoint with
					<code class="font-mono text-[0.875em]">execution.createScope()</code>.
				</p>
			{:else if serverPlatform === 'hono'}
				<p class="m-0 text-sm leading-relaxed text-foreground-light">
					Hono scopes each HTTP request for you. Wrap every other entrypoint with
					<code class="font-mono text-[0.875em]">execution.createScope()</code>.
				</p>
			{:else}
				<p class="m-0 text-sm leading-relaxed text-foreground-light">
					Wrap each entrypoint with
					<code class="font-mono text-[0.875em]">execution.createScope()</code> so recorder state
					stays scoped.
				</p>
			{/if}
		</div>
	</div>
</section>

<section aria-labelledby={RUNTIME_RECORDER_OVERVIEW_SECTIONS.whereToGo.id}>
	<h2
		id={RUNTIME_RECORDER_OVERVIEW_SECTIONS.whereToGo.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_OVERVIEW_SECTIONS.whereToGo.label}
	</h2>
	<ol
		class="m-0 max-w-2xl list-decimal space-y-3 pl-5 leading-relaxed text-foreground-light sm:text-sm"
	>
		<li>
			Check <a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath(linkPlatform, 'runtimeRecorderCompatibility')}
			>auto-instrumentation support</a> for your runtime and build.
		</li>
		<li>
			Follow <a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath(linkPlatform, 'runtimeRecorderSetup')}
			>Instrumentation &amp; executions</a> to instrument, scope work, and tune the recorder.
		</li>
	</ol>
</section>
