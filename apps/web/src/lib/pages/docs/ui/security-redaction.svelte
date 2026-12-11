<script lang="ts">
	import { page } from '$app/state';
	import { SECURITY_REDACTION_SECTIONS } from '../lib';
	import { getDocsLinkPlatform } from '../lib/docs-platform';
	import { deriveRedactionInitExample, ignoreFileExample } from '../lib/security-content';
	import DocsCodeBlock from './docs-code-block.svelte';

	const platform = $derived(getDocsLinkPlatform(page.url.pathname));
	const initExample = $derived(deriveRedactionInitExample(platform));
</script>

<header class="mb-12">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Redaction
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		You decide what leaves your app. Rasputin hides values whose property names look like secrets,
		and extra names you pass in
		<code class="font-mono text-[0.875em]">redactKeys</code>. Skip files when you need to.
	</p>
</header>

<div class="space-y-12">
	<section aria-labelledby={SECURITY_REDACTION_SECTIONS.automaticRedaction.id}>
		<h2
			id={SECURITY_REDACTION_SECTIONS.automaticRedaction.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SECURITY_REDACTION_SECTIONS.automaticRedaction.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Values whose names are the secret itself are redacted at ingest before grouping or
			persistence, including
			<code class="font-mono text-[0.875em]">password</code>,
			<code class="font-mono text-[0.875em]">cookie</code>,
			<code class="font-mono text-[0.875em]">authorization</code>,
			<code class="font-mono text-[0.875em]">secret</code>, and similar. The SDK sends bounded raw
			values; it does not match process environment secrets locally. Matching is by property name
			only. Secret-shaped strings in messages or unnamed fields are not classified.
		</p>
	</section>

	<section aria-labelledby={SECURITY_REDACTION_SECTIONS.redactKeys.id}>
		<h2
			id={SECURITY_REDACTION_SECTIONS.redactKeys.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SECURITY_REDACTION_SECTIONS.redactKeys.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Add extra property names to
			<code class="font-mono text-[0.875em]">executionRecorder.redactKeys</code>. They are copied at
			init and sent with ingest batches. Matching is case-insensitive. Clients that omit
			<code class="font-mono text-[0.875em]">redact_keys</code> still get the default sensitive
			names. Use
			<code class="font-mono text-[0.875em]">excludeSources</code> to skip noisy files.
		</p>
		<DocsCodeBlock
			code={initExample}
			language="typescript"
			copyLabel="Copy redaction configuration"
		/>
	</section>

	<section aria-labelledby={SECURITY_REDACTION_SECTIONS.skipFiles.id}>
		<h2
			id={SECURITY_REDACTION_SECTIONS.skipFiles.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SECURITY_REDACTION_SECTIONS.skipFiles.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Put
			<code class="font-mono text-[0.875em]">// @rasputin-ignore-file</code>
			at the top of a file, followed by a blank line, to skip instrumentation. Nothing in that file is
			recorded. If you compile with <code class="font-mono text-[0.875em]">tsc</code>, leave
			<code class="font-mono text-[0.875em]">removeComments</code> off, or the comment is lost.
		</p>
		<DocsCodeBlock
			code={ignoreFileExample}
			language="typescript"
			copyLabel="Copy ignore-file example"
		/>
		<p class="mt-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			To skip a folder or function without a comment, add a glob or pattern to
			<code class="font-mono text-[0.875em]">executionRecorder.excludeSources</code>.
		</p>
	</section>
</div>
