<script lang="ts">
	import { page } from '$app/state';
	import { BASIC_USAGE_SECTIONS } from '../lib';
	import { getServerUsageClientOptions } from '../lib/basic-usage-content';
	import {
		getDocsLinkPlatform,
		getDocsServerPlatform,
		getDocsTrackSdkLabel,
	} from '../lib/docs-platform';
	import {
		deriveCaptureWithObservationExample,
		deriveClientName,
	} from '../lib/runtime-recorder-content';
	import { DocsCodeBlock } from '.';

	const serverPlatform = $derived(getDocsServerPlatform(page.url.pathname));
	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const captureExceptionExample = $derived(deriveCaptureWithObservationExample(serverPlatform));

	const flushExample = $derived(`await ${deriveClientName(serverPlatform)}.flush();`);

	const options = $derived(getServerUsageClientOptions(linkPlatform));
	const clientLabel = $derived(getDocsTrackSdkLabel(linkPlatform));
</script>

<header class="mb-12">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Capture &amp; report errors
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Use the {clientLabel} client to report handled errors. Long-running servers flush on their own.
	</p>
</header>

<section aria-labelledby={BASIC_USAGE_SECTIONS.captureExceptions.id}>
	<h2
		id={BASIC_USAGE_SECTIONS.captureExceptions.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{BASIC_USAGE_SECTIONS.captureExceptions.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Uncaught errors are reported automatically. Call
		<code class="font-mono text-[0.875em]">captureException</code> for errors you handle yourself. To
		attach runtime recorder evidence, pass
		<code class="font-mono text-[0.875em]">observation</code> from
		<code class="font-mono text-[0.875em]">scope.observeError(error)</code>.
	</p>
	<DocsCodeBlock
		code={captureExceptionExample}
		language="typescript"
		copyLabel="Copy captureException example"
	/>
</section>

<section class="mt-12" aria-labelledby={BASIC_USAGE_SECTIONS.sendPendingEvents.id}>
	<h2
		id={BASIC_USAGE_SECTIONS.sendPendingEvents.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{BASIC_USAGE_SECTIONS.sendPendingEvents.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Events send in the background. Long-running servers flush on their own. Call
		<code class="font-mono text-[0.875em]">flush</code> before a script or one-off process exits.
	</p>
	<DocsCodeBlock code={flushExample} language="typescript" copyLabel="Copy flush example" />
</section>

<section class="mt-12" aria-labelledby={BASIC_USAGE_SECTIONS.clientOptions.id}>
	<h2
		id={BASIC_USAGE_SECTIONS.clientOptions.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{BASIC_USAGE_SECTIONS.clientOptions.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Options for <code class="font-mono text-[0.875em]">RasputinInit</code>. Source paths are usually
		inferred from your packages.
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
				{#each options as option (option.name)}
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
