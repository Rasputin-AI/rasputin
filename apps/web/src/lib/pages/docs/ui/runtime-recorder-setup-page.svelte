<script lang="ts">
	import { page } from '$app/state';
	import { getAutoInstrumentationPrompt, RUNTIME_RECORDER_SETUP_SECTIONS } from '../lib';
	import { getDocsLinkPlatform, getDocsServerPlatform } from '../lib/docs-platform';
	import {
		deriveRecorderDirectTsScripts,
		recorderBuildInstrumentationScripts,
	} from '../lib/runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import DocsCopyPromptButton from './docs-copy-prompt-button.svelte';
	import RuntimeRecorderAdaptiveModeSection from './runtime-recorder-adaptive-mode-section.svelte';
	import RuntimeRecorderConfigSections from './runtime-recorder-config-sections.svelte';
	import RuntimeRecorderExecutionsSections from './runtime-recorder-executions-sections.svelte';
	import RuntimeRecorderManualInstrumentationSection from './runtime-recorder-manual-instrumentation-section.svelte';

	const serverPlatform = $derived(getDocsServerPlatform(page.url.pathname));
	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const prompt = $derived(getAutoInstrumentationPrompt(linkPlatform));
	const directTsScripts = $derived(deriveRecorderDirectTsScripts(serverPlatform));
</script>


<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Instrumentation &amp; executions
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Instrument functions, scope each unit of work, and tune recorder limits if you need to.
	</p>
</header>

<div class="space-y-12">
	<section aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.automaticInstrumentation.id}>
		<h2
			id={RUNTIME_RECORDER_SETUP_SECTIONS.automaticInstrumentation.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.automaticInstrumentation.label}
		</h2>
		{#if serverPlatform === 'elysia'}
			<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Use the same build and start flags as Node when you ship compiled JavaScript. HTTP requests are
				scoped by the Elysia plugin (see Executions).
			</p>
		{:else if serverPlatform === 'express'}
			<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Use the same build and start flags as Node when you ship compiled JavaScript. HTTP requests are
				scoped by the Express middleware (see Executions).
			</p>
		{:else if serverPlatform === 'fastify'}
			<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Use the same build and start flags as Node when you ship compiled JavaScript. HTTP requests are
				scoped by the Fastify plugin (see Executions).
			</p>
		{:else if serverPlatform === 'hono'}
			<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Use the same build and start flags as Node when you ship compiled JavaScript. HTTP requests are
				scoped by the Hono middleware (see Executions).
			</p>
		{:else}
			<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Wrap functions at build time or when the process starts so Rasputin can observe calls.
			</p>
		{/if}

		<h3
			id={RUNTIME_RECORDER_SETUP_SECTIONS.compiledJavaScript.id}
			class="mb-2 text-base font-medium"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.compiledJavaScript.label}
		</h3>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Use this in production. Build as you already do, then run
			<code class="font-mono text-[0.875em]">rasputin-instrument</code> on the output. Start the
			process normally, with no extra flags.
		</p>
		<DocsCodeBlock
			code={recorderBuildInstrumentationScripts}
			language="json"
			copyLabel="Copy build scripts"
		/>
		<p class="mt-4 mb-6 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Emit <code class="font-mono text-[0.875em]">.js.map</code> files next to the output so stack
			frames map back to <code class="font-mono text-[0.875em]">.ts</code>.
		</p>

		<h3
			id={RUNTIME_RECORDER_SETUP_SECTIONS.runningTypeScriptDirectly.id}
			class="mb-2 text-base font-medium"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.runningTypeScriptDirectly.label}
		</h3>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			<code class="font-mono text-[0.875em]">rasputin-instrument</code> rewrites compiled
			<code class="font-mono text-[0.875em]">.js</code> files on disk. It does not run when you start
			TypeScript with Bun. Use
			<code class="font-mono text-[0.875em]">--preload</code> /
			<code class="font-mono text-[0.875em]">--import</code> so files are wrapped as they load.
		</p>
		<DocsCodeBlock code={directTsScripts} language="json" copyLabel="Copy start scripts" />
		<p class="mt-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Use those flags while you run TypeScript locally. In production, instrument at build time
			instead. Wrapping files at startup is slower and uses more memory.
		</p>
		<div class="mt-4">
			<DocsCopyPromptButton
				{prompt}
				label="Copy instrumentation prompt"
				copiedLabel="Instrumentation prompt copied"
			/>
		</div>
	</section>

	<RuntimeRecorderExecutionsSections />

	<RuntimeRecorderManualInstrumentationSection />

	<RuntimeRecorderAdaptiveModeSection />

	<RuntimeRecorderConfigSections />
</div>
