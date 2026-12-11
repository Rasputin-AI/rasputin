<script lang="ts">
	import { page } from '$app/state';
	import { COMPATIBILITY_SECTIONS } from '../lib';
	import {
		buildRows,
		frameworkRows,
		ignoredFileExample,
		runtimeRows,
	} from '../lib/compatibility-content';
	import { type DocsPlatform, getDocsPath } from '../lib/docs-platform';
	import { getDocsSidebarPlatform } from '../lib/docs-sidebar-platform.svelte';
	import DocsCodeBlock from './docs-code-block.svelte';

	// SvelteKit sets up through its own plugin, so these links go to the Node.js guides instead.
	const toServerGuide = (platform: DocsPlatform): DocsPlatform => {
		if (platform === 'sveltekit') return 'node';

		return platform;
	};

	const guidePlatform = $derived(
		toServerGuide(getDocsSidebarPlatform(page.url.pathname) ?? 'node'),
	);
	const setupPath = $derived(getDocsPath(guidePlatform, 'runtimeRecorderSetup'));
	const executionsPath = $derived(getDocsPath(guidePlatform, 'runtimeRecorderExecutions'));
</script>

<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Compatibility
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Check that your setup works with Rasputin, and find the fix if something looks off.
	</p>
</header>

<div class="space-y-12">
	<section aria-labelledby={COMPATIBILITY_SECTIONS.runtimes.id}>
		<h2
			id={COMPATIBILITY_SECTIONS.runtimes.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{COMPATIBILITY_SECTIONS.runtimes.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Rasputin needs a process that keeps running between requests.
		</p>
		<div class="overflow-x-auto rounded-md border border-border-default">
			<table class="w-full border-collapse text-left text-sm">
				<thead class="bg-background-alternative text-foreground-light">
					<tr>
						<th class="px-4 py-3 font-medium">Runtime</th>
						<th class="px-4 py-3 font-medium">Support</th>
					</tr>
				</thead>
				<tbody>
					{#each runtimeRows as row (row.name)}
						<tr class="border-t border-border-default">
							<td class="px-4 py-3">{row.name}</td>
							<td class="px-4 py-3 text-foreground-light">{row.support}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section aria-labelledby={COMPATIBILITY_SECTIONS.frameworks.id}>
		<h2
			id={COMPATIBILITY_SECTIONS.frameworks.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{COMPATIBILITY_SECTIONS.frameworks.label}
		</h2>
		<div class="overflow-x-auto rounded-md border border-border-default">
			<table class="w-full border-collapse text-left text-sm">
				<thead class="bg-background-alternative text-foreground-light">
					<tr>
						<th class="px-4 py-3 font-medium">Framework</th>
						<th class="px-4 py-3 font-medium">SDK</th>
					</tr>
				</thead>
				<tbody>
					{#each frameworkRows as row (row.name)}
						<tr class="border-t border-border-default">
							<td class="px-4 py-3">{row.name}</td>
							<td class="px-4 py-3">
								<a
									class="font-medium text-brand-link hover:underline"
									href={getDocsPath(row.platform, 'installation')}>{row.packageName}</a
								>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section aria-labelledby={COMPATIBILITY_SECTIONS.builds.id}>
		<h2
			id={COMPATIBILITY_SECTIONS.builds.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{COMPATIBILITY_SECTIONS.builds.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			This is what the runtime recorder needs to see your functions. SvelteKit is covered by its own
			Vite plugin.
		</p>
		<div class="overflow-x-auto rounded-md border border-border-default">
			<table class="w-full border-collapse text-left text-sm">
				<thead class="bg-background-alternative text-foreground-light">
					<tr>
						<th class="px-4 py-3 font-medium">How your app runs</th>
						<th class="px-4 py-3 font-medium">Setup</th>
					</tr>
				</thead>
				<tbody>
					{#each buildRows as row (row.name)}
						<tr class="border-t border-border-default">
							<td class="px-4 py-3">{row.name}</td>
							<td class="px-4 py-3 text-foreground-light">
								{#if row.anchor}
									<a
										class="font-medium text-brand-link hover:underline"
										href="{setupPath}#{row.anchor}">{row.support}</a
									>
								{:else}
									{row.support}
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="mt-3 max-w-2xl text-sm leading-relaxed text-foreground-light">
			Not supported? You can still
			<a
				class="font-medium text-brand-link hover:underline"
				href="{executionsPath}#manual-instrumentation">record chosen functions by hand</a
			>.
		</p>
	</section>

	<section
		class="space-y-8"
		aria-labelledby={COMPATIBILITY_SECTIONS.knownLimitations.id}
	>
		<h2
			id={COMPATIBILITY_SECTIONS.knownLimitations.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{COMPATIBILITY_SECTIONS.knownLimitations.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			The first one breaks code while your app runs. The other two only change what Rasputin shows
			you, and your app behaves normally.
		</p>

		<div>
			<h3 id={COMPATIBILITY_SECTIONS.copiedFunctions.id} class="mb-2 text-base font-medium">
				{COMPATIBILITY_SECTIONS.copiedFunctions.label}
			</h3>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">What happens:</strong> your build succeeds, then your app
				throws this error when the affected line runs.
			</p>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">Why:</strong> a function was turned into text and run somewhere else. This includes inline
				functions, such as <code class="font-mono text-[0.875em]">page.evaluate(() => document.title)</code> in Playwright or Puppeteer.
			</p>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">Fix:</strong> start the file that holds the function with
				<code class="font-mono text-[0.875em]">// @rasputin-ignore-file</code> and a blank line. Nothing
				in that file is recorded, so keep this code in a file of its own.
			</p>
			<DocsCodeBlock
				code={ignoredFileExample}
				language="typescript"
				copyLabel="Copy ignored file example"
			/>
			<p class="mt-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				With esbuild or tsup, also set <code class="font-mono text-[0.875em]">keepNames: false</code> if you then see
				<code class="font-mono text-[0.875em]">__name is not defined</code>. Minified builds lose function names with it off.
			</p>
		</div>

		<div>
			<h3 id={COMPATIBILITY_SECTIONS.wrongNames.id} class="mb-2 text-base font-medium">
				{COMPATIBILITY_SECTIONS.wrongNames.label}
			</h3>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">What happens:</strong> errors from your workspace packages appear as your app's own, functions get names
				like <code class="font-mono text-[0.875em]">Function.open</code> or <code class="font-mono text-[0.875em]">n.find</code>, and errors can group differently.
			</p>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">Why:</strong> you start a bundle with <code class="font-mono text-[0.875em]">node --enable-source-maps</code>, so Node rewrites stack
				traces before Rasputin reads them.
			</p>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">Fix:</strong> remove the flag. Rasputin reads your source maps itself. Your own logs will then
				point at the bundle.
			</p>
		</div>

		<div>
			<h3 id={COMPATIBILITY_SECTIONS.missingNames.id} class="mb-2 text-base font-medium">
				{COMPATIBILITY_SECTIONS.missingNames.label}
			</h3>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">What happens:</strong> errors from your workspace packages appear as your app's own, and class names can
				show up renamed.
			</p>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">Why:</strong> the plugin records these names in your source maps. They are lost if the maps are
				inline, or rewritten after the plugin runs.
			</p>
			<p class="mb-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
				<strong class="font-medium text-foreground-default">Fix:</strong> use <code class="font-mono text-[0.875em]">sourcemap: true</code>, not <code class="font-mono text-[0.875em]">'inline'</code>. With tsup, turn off
				<code class="font-mono text-[0.875em]">treeshake</code>, and also <code class="font-mono text-[0.875em]">splitting</code> for CommonJS output.
			</p>
		</div>
	</section>
</div>
