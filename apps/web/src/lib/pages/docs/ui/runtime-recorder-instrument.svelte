<script lang="ts">
	import { page } from '$app/state';
	import { getAutoInstrumentationPrompt, INSTRUMENT_SECTIONS } from '../lib';
	import { getDocsLinkPlatform, getDocsPath, getDocsServerPlatform } from '../lib/docs-platform';
	import {
		compiledScripts,
		deriveEsbuildExample,
		deriveNoBuildScripts,
		deriveTsupExample,
		deriveViteExample,
	} from '../lib/instrument-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import DocsCopyPromptButton from './docs-copy-prompt-button.svelte';

	const serverPlatform = $derived(getDocsServerPlatform(page.url.pathname));
	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const prompt = $derived(getAutoInstrumentationPrompt(linkPlatform));
</script>

<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Instrument your code
	</h1>
	<p class="mb-4 max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		This is how Rasputin sees your function calls. Pick the one that matches how your app runs in
		production:
	</p>
	<ul
		class="m-0 mb-5 max-w-2xl list-disc space-y-1 pl-5 leading-relaxed text-foreground-light sm:text-sm"
	>
		<li>
			<a
				class="font-medium text-brand-link hover:underline"
				href="#{INSTRUMENT_SECTIONS.bundled.id}">I bundle it</a
			> (Vite, Rolldown, tsdown, Rollup, esbuild, or tsup)
		</li>
		<li>
			<a
				class="font-medium text-brand-link hover:underline"
				href="#{INSTRUMENT_SECTIONS.compiledJavaScript.id}">I compile it with tsc</a
			>
		</li>
		<li>
			<a
				class="font-medium text-brand-link hover:underline"
				href="#{INSTRUMENT_SECTIONS.noBuildStep.id}">I run it without a build step</a
			>
		</li>
		<li>
			Something else?
			<a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath(linkPlatform, 'compatibility')}>Check compatibility</a
			>.
		</li>
	</ul>
	<DocsCopyPromptButton
		{prompt}
		label="Copy instrumentation prompt"
		copiedLabel="Instrumentation prompt copied"
	/>
</header>

<div class="space-y-12">
	<section class="space-y-10" aria-labelledby={INSTRUMENT_SECTIONS.bundled.id}>
		<div>
			<h2
				id={INSTRUMENT_SECTIONS.bundled.id}
				class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
			>
				{INSTRUMENT_SECTIONS.bundled.label}
			</h2>
			<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Add the Rasputin plugin to your build. It ships with the SDK you already installed. Give it the
				same release as your client, and set both variables where you build, not only where you run.
			</p>
		</div>

		<div>
			<h3 id={INSTRUMENT_SECTIONS.rolldownAndVite.id} class="mb-3 text-base font-medium">
				{INSTRUMENT_SECTIONS.rolldownAndVite.label}
			</h3>
			<DocsCodeBlock
				code={deriveViteExample(serverPlatform)}
				language="typescript"
				copyLabel="Copy Vite config"
			/>
			<p class="mt-4 mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Rolldown, tsdown, and Rollup take the same
				<code class="font-mono text-[0.875em]">rasputin()</code> in their plugins list.
			</p>
			<ul
				class="m-0 max-w-2xl list-disc space-y-2 pl-5 leading-relaxed text-foreground-light sm:text-sm"
			>
				<li>
					<strong class="font-medium text-foreground-default">Vite:</strong> the plugin runs on server
					(SSR) builds. Your frontend and dev server are left alone.
				</li>
				<li>
					<strong class="font-medium text-foreground-default">tsdown:</strong> add your workspace
					packages to <code class="font-mono text-[0.875em]">deps.alwaysBundle</code>, or they won't
					be recorded.
				</li>
				<li>
					<strong class="font-medium text-foreground-default">Rollup:</strong> list
					<code class="font-mono text-[0.875em]">rasputin</code> first, before your TypeScript plugin.
					If you minify, keep function and class names.
				</li>
			</ul>
		</div>

		<div>
			<h3 id={INSTRUMENT_SECTIONS.esbuildAndTsup.id} class="mb-3 text-base font-medium">
				{INSTRUMENT_SECTIONS.esbuildAndTsup.label}
			</h3>
			<div class="space-y-4">
				<DocsCodeBlock
					code={deriveEsbuildExample(serverPlatform)}
					language="javascript"
					copyLabel="Copy esbuild script"
				/>
				<DocsCodeBlock
					code={deriveTsupExample(serverPlatform)}
					language="typescript"
					copyLabel="Copy tsup config"
				/>
			</div>
			<p class="mt-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				List <code class="font-mono text-[0.875em]">rasputin</code> after any other plugin that loads
				source files.
			</p>
		</div>

		<div>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Then build and start as usual, without
				<code class="font-mono text-[0.875em] whitespace-nowrap">--preload</code> or
				<code class="font-mono text-[0.875em] whitespace-nowrap">--import</code>. Source maps are turned on for you if
				you haven't set them, and your source code is left out of them. tsup is the exception, so set
				them yourself there. The build tells you it worked:
			</p>
			<DocsCodeBlock
				code="[rasputin] instrumented 42 functions in 7 files"
				language="plaintext"
				copyLabel="Copy build message"
			/>
		</div>
	</section>

	<section aria-labelledby={INSTRUMENT_SECTIONS.compiledJavaScript.id}>
		<h2
			id={INSTRUMENT_SECTIONS.compiledJavaScript.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{INSTRUMENT_SECTIONS.compiledJavaScript.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Build as you do now, then run
			<code class="font-mono text-[0.875em]">rasputin-instrument</code> on the output. Turn on
			<code class="font-mono text-[0.875em]">sourceMap</code> in
			<code class="font-mono text-[0.875em]">tsconfig.json</code>, so stack traces point at your
			TypeScript.
		</p>
		<DocsCodeBlock code={compiledScripts} language="json" copyLabel="Copy build scripts" />
		{#if serverPlatform !== 'node'}
			<p class="mt-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				Using pnpm? Also install <code class="font-mono text-[0.875em]">@rasputin-ai/node</code>,
				which provides the <code class="font-mono text-[0.875em]">rasputin-instrument</code> command.
			</p>
		{/if}
	</section>

	<section aria-labelledby={INSTRUMENT_SECTIONS.noBuildStep.id}>
		<h2
			id={INSTRUMENT_SECTIONS.noBuildStep.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{INSTRUMENT_SECTIONS.noBuildStep.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Add one flag to your start command, and Rasputin instruments each file as it loads. Use
			<code class="font-mono text-[0.875em] whitespace-nowrap">--preload</code> with Bun, or
			<code class="font-mono text-[0.875em] whitespace-nowrap">--import</code> with Node.js for JavaScript files.
		</p>
		<DocsCodeBlock
			code={deriveNoBuildScripts(serverPlatform)}
			language="json"
			copyLabel="Copy start scripts"
		/>
		<p class="mt-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Startup is slower and uses more memory this way. If you have a build step, instrument there
			instead.
		</p>
		<p class="mt-6 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Next:
			<a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath(linkPlatform, 'runtimeRecorderExecutions')}>scope your executions</a
			>
		</p>
	</section>
</div>
