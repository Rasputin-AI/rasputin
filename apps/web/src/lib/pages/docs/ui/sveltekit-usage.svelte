<script lang="ts">
	import { SVELTEKIT_USAGE_SECTIONS } from '../lib';
	import {
		sveltekitCaptureExceptionExample,
		sveltekitFlushExample,
		sveltekitServerOptions,
	} from '../lib/sveltekit-usage-content';
	import DocsCodeBlock from './docs-code-block.svelte';
</script>

<header class="mb-12">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Capture &amp; report errors
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Unexpected errors go through server hooks. Use the Node runtime to report handled errors.
	</p>
</header>

<section aria-labelledby={SVELTEKIT_USAGE_SECTIONS.unexpectedErrors.id}>
	<h2
		id={SVELTEKIT_USAGE_SECTIONS.unexpectedErrors.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{SVELTEKIT_USAGE_SECTIONS.unexpectedErrors.label}
	</h2>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Server <code class="font-mono text-[0.875em]">handleError</code> reports unexpected failures.
		<code class="font-mono text-[0.875em]">error()</code>,
		<code class="font-mono text-[0.875em]">redirect()</code>, and
		<code class="font-mono text-[0.875em]">fail()</code> are not reported. Server
		<code class="font-mono text-[0.875em]">handleError</code> attaches runtime recorder evidence when
		the recorder is on.
	</p>
</section>

<section class="mt-12" aria-labelledby={SVELTEKIT_USAGE_SECTIONS.captureExceptions.id}>
	<h2
		id={SVELTEKIT_USAGE_SECTIONS.captureExceptions.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{SVELTEKIT_USAGE_SECTIONS.captureExceptions.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Call <code class="font-mono text-[0.875em]">captureException</code> on the server runtime for
		handled errors. Pass <code class="font-mono text-[0.875em]">observation</code> from
		<code class="font-mono text-[0.875em]">scope.observeError(error)</code> to attach recorder
		evidence.
	</p>
	<DocsCodeBlock
		code={sveltekitCaptureExceptionExample}
		language="typescript"
		copyLabel="Copy captureException example"
	/>
</section>

<section class="mt-12" aria-labelledby={SVELTEKIT_USAGE_SECTIONS.sendPendingEvents.id}>
	<h2
		id={SVELTEKIT_USAGE_SECTIONS.sendPendingEvents.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{SVELTEKIT_USAGE_SECTIONS.sendPendingEvents.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		adapter-node servers flush on shutdown. Call
		<code class="font-mono text-[0.875em]">flush</code> yourself before a script or other short-lived
		process exits.
	</p>
	<DocsCodeBlock code={sveltekitFlushExample} language="typescript" copyLabel="Copy flush example" />
</section>

<section class="mt-12" aria-labelledby={SVELTEKIT_USAGE_SECTIONS.serverOptions.id}>
	<h2
		id={SVELTEKIT_USAGE_SECTIONS.serverOptions.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{SVELTEKIT_USAGE_SECTIONS.serverOptions.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Pass these fields to <code class="font-mono text-[0.875em]">node()</code>.
	</p>
	<div class="overflow-x-auto rounded-md border border-border-default">
		<table class="w-full min-w-152 border-collapse text-left text-sm">
			<thead class="bg-background-alternative text-foreground-light">
				<tr>
					<th class="px-4 py-3 font-medium">Field</th>
					<th class="px-4 py-3 font-medium">Required</th>
					<th class="px-4 py-3 font-medium">What it does</th>
				</tr>
			</thead>
			<tbody>
				{#each sveltekitServerOptions as option (option.name)}
					<tr class="border-t border-border-default">
						<td class="px-4 py-3 text-xs">
							{#if option.href}
								<a class="text-brand-link hover:underline" href={option.href}>
									<code class="font-mono">{option.name}</code>
								</a>
							{:else}
								<code class="font-mono">{option.name}</code>
							{/if}
						</td>
						<td class="px-4 py-3">
							<span
								class="rounded-pill border px-2 py-0.5 text-xs {option.requirement.startsWith(
									'Required',
								)
									? 'border-brand-300 text-brand-link'
									: 'border-border-default text-foreground-light'}"
							>
								{option.requirement}
							</span>
						</td>
						<td class="px-4 py-3 text-foreground-light">{option.description}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
