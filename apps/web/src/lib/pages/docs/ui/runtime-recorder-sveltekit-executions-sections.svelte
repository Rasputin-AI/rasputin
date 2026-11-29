<script lang="ts">
	import { RUNTIME_RECORDER_SETUP_SECTIONS } from '../lib';
	import { sveltekitBackgroundJobScopeExample } from '../lib/sveltekit-runtime-recorder-content';
	import { sveltekitCaptureExceptionExample } from '../lib/sveltekit-usage-content';
	import DocsCodeBlock from './docs-code-block.svelte';
</script>

<section class="space-y-10" aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.executions.id}>
	<div>
		<h2
			id={RUNTIME_RECORDER_SETUP_SECTIONS.executions.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.executions.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			An execution groups instrumented calls for one request or task. Recorder state is attached when
			that work fails.
		</p>
	</div>

	<div aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.httpRequests.id}>
		<h3
			id={RUNTIME_RECORDER_SETUP_SECTIONS.httpRequests.id}
			class="mb-2 text-base font-medium"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.httpRequests.label}
		</h3>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			<code class="font-mono text-[0.875em]">rasputinServerHooks</code> scopes each HTTP request. Do
			not wrap <code class="font-mono text-[0.875em]">handle</code>,
			<code class="font-mono text-[0.875em]">load</code>, actions, or
			<code class="font-mono text-[0.875em]">+server.ts</code> again.
		</p>
	</div>

	<div aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.backgroundJobs.id}>
		<h3
			id={RUNTIME_RECORDER_SETUP_SECTIONS.backgroundJobs.id}
			class="mb-2 text-base font-medium"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.backgroundJobs.label}
		</h3>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			For cron, queues, and other non-HTTP entrypoints, call
			<code class="font-mono text-[0.875em]">createRequestScope</code> on the
			<code class="font-mono text-[0.875em]">ServerRuntime</code> from
			<code class="font-mono text-[0.875em]">node()</code> with a clear
			<code class="font-mono text-[0.875em]">route</code> label:
		</p>
		<DocsCodeBlock
			code={sveltekitBackgroundJobScopeExample}
			language="typescript"
			copyLabel="Copy background job scope example"
		/>
	</div>

	<div aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.executionLifecycle.id}>
		<h3
			id={RUNTIME_RECORDER_SETUP_SECTIONS.executionLifecycle.id}
			class="mb-2 text-base font-medium"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.executionLifecycle.label}
		</h3>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			<code class="font-mono text-[0.875em]">scope.run()</code> does not await for you. To attach
			recorder evidence from a scope you opened, pass
			<code class="font-mono text-[0.875em]">observation</code> from
			<code class="font-mono text-[0.875em]">scope.observeError(error)</code> to
			<code class="font-mono text-[0.875em]">captureException</code>.
		</p>
		<DocsCodeBlock
			code={sveltekitCaptureExceptionExample}
			language="typescript"
			copyLabel="Copy captureException with observation"
		/>
	</div>
</section>
