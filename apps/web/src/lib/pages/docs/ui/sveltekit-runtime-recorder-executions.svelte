<script lang="ts">
	import { EXECUTIONS_SECTIONS } from '../lib';
	import { sveltekitBackgroundJobScopeExample } from '../lib/sveltekit-runtime-recorder-content';
	import { sveltekitCaptureExceptionExample } from '../lib/sveltekit-usage-content';
	import DocsCodeBlock from './docs-code-block.svelte';
</script>

<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Executions
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		An execution is one run of work: an HTTP request, a background job, a scheduled run, or any
		custom work you define. Rasputin records what happens inside it.
	</p>
</header>

<div class="space-y-12">
	<section aria-labelledby={EXECUTIONS_SECTIONS.httpRequests.id}>
		<h2
			id={EXECUTIONS_SECTIONS.httpRequests.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{EXECUTIONS_SECTIONS.httpRequests.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			<code class="font-mono text-[0.875em]">rasputinServerHooks</code> scopes every request for you.
			Don't wrap <code class="font-mono text-[0.875em]">handle</code>,
			<code class="font-mono text-[0.875em]">load</code>, actions, or
			<code class="font-mono text-[0.875em]">+server.ts</code> again.
		</p>
	</section>

	<section aria-labelledby={EXECUTIONS_SECTIONS.backgroundJobs.id}>
		<h2
			id={EXECUTIONS_SECTIONS.backgroundJobs.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{EXECUTIONS_SECTIONS.backgroundJobs.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			For cron runs, queues, and other work outside a request, call
			<code class="font-mono text-[0.875em]">createRequestScope</code> on the server that
			<code class="font-mono text-[0.875em]">node()</code> returns, with a clear
			<code class="font-mono text-[0.875em]">route</code> name:
		</p>
		<DocsCodeBlock
			code={sveltekitBackgroundJobScopeExample}
			language="typescript"
			copyLabel="Copy background job scope example"
		/>
	</section>

	<section aria-labelledby={EXECUTIONS_SECTIONS.executionLifecycle.id}>
		<h2
			id={EXECUTIONS_SECTIONS.executionLifecycle.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{EXECUTIONS_SECTIONS.executionLifecycle.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			<code class="font-mono text-[0.875em]">scope.run()</code> doesn't await for you. Pass the result
			of <code class="font-mono text-[0.875em]">observeError()</code> to
			<code class="font-mono text-[0.875em]">captureException()</code>, so the recording is attached
			to the error.
		</p>
		<DocsCodeBlock
			code={sveltekitCaptureExceptionExample}
			language="typescript"
			copyLabel="Copy captureException with observation"
		/>
	</section>
</div>
