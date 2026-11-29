<script lang="ts">
	import { SVELTEKIT_INSTALLATION_SECTIONS } from '../lib';
	import { getDocsPath } from '../lib/docs-platform';
	import { type PackageManager, packageManagers } from '../lib/installation-package-managers';
	import {
		sveltekitPackageName,
		sveltekitServerHooksExample,
		sveltekitVitePluginExample,
	} from '../lib/sveltekit-installation-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import InstallationStep from './installation-step.svelte';

	let packageManager = $state<PackageManager>('npm');

	const selectedPackageManager = $derived(
		packageManagers.find((manager) => manager.id === packageManager)!,
	);
	const installation = $derived(`${selectedPackageManager.command} ${sveltekitPackageName}`);
</script>

<ol class="m-0 list-none p-0">
	<InstallationStep step={1}>
		<h2
			id={SVELTEKIT_INSTALLATION_SECTIONS.installThePackage.id}
			class="mb-1.5 text-lg font-medium tracking-[-0.015em] sm:text-base"
		>
			{SVELTEKIT_INSTALLATION_SECTIONS.installThePackage.label}
		</h2>
		<p class="mb-4 leading-relaxed text-foreground-light sm:mb-3 sm:text-sm">
			Add the SvelteKit SDK to your app. It covers the Vite plugin and server hooks.
		</p>
		<div class="overflow-hidden rounded-md border border-border-default bg-background-alternative">
			<div class="flex gap-1 border-b border-border-default px-2 pt-2">
				{#each packageManagers as manager (manager.id)}
					<button
						type="button"
						class="cursor-pointer rounded-t-sm px-2 py-1 text-xs {packageManager === manager.id
							? 'bg-background-default text-foreground-default'
							: 'text-foreground-lighter'}"
						aria-pressed={packageManager === manager.id}
						onclick={() => (packageManager = manager.id)}
					>
						{manager.label}
					</button>
				{/each}
			</div>
			<DocsCodeBlock
				code={installation}
				language="bash"
				copyLabel="Copy installation command"
				class="rounded-none border-0"
			/>
		</div>
	</InstallationStep>

	<InstallationStep step={2}>
		<h2
			id={SVELTEKIT_INSTALLATION_SECTIONS.addTheVitePlugin.id}
			class="mb-1.5 text-lg font-medium tracking-[-0.015em] sm:text-base"
		>
			{SVELTEKIT_INSTALLATION_SECTIONS.addTheVitePlugin.label}
		</h2>
		<p class="mb-4 leading-relaxed text-foreground-light sm:mb-3 sm:text-sm">
			Add the plugin before <code class="font-mono text-[0.875em]">sveltekit()</code>. It instruments
			SSR modules. Pass <code class="font-mono text-[0.875em]">projectApiKey</code> so the plugin can
			upload the server instrumentation manifest.
		</p>
		<DocsCodeBlock
			code={sveltekitVitePluginExample}
			language="typescript"
			copyLabel="Copy Vite plugin"
		/>
		<a
			class="mt-4 inline-flex items-center gap-1 text-[0.9375rem] font-medium text-brand-link hover:underline sm:text-[13px]"
			href={getDocsPath('sveltekit', 'configureReleases')}
		>
			How to set the release at build time
		</a>
	</InstallationStep>

	<InstallationStep step={3}>
		<h2
			id={SVELTEKIT_INSTALLATION_SECTIONS.addHooks.id}
			class="mb-1.5 text-lg font-medium tracking-[-0.015em] sm:text-base"
		>
			{SVELTEKIT_INSTALLATION_SECTIONS.addHooks.label}
		</h2>
		<p class="mb-4 leading-relaxed text-foreground-light sm:mb-3 sm:text-sm">
			<code class="font-mono text-[0.875em]">hooks.server.ts</code> reports errors and scopes HTTP.
			Pass <code class="font-mono text-[0.875em]">building</code> during prerender. Forward existing
			<code class="font-mono text-[0.875em]">init</code>,
			<code class="font-mono text-[0.875em]">handle</code>, or
			<code class="font-mono text-[0.875em]">handleError</code> via the matching options.
		</p>
		<DocsCodeBlock
			code={sveltekitServerHooksExample}
			language="typescript"
			copyLabel="Copy server hooks"
		/>
	</InstallationStep>

	<InstallationStep step={4} last>
		<h2
			id={SVELTEKIT_INSTALLATION_SECTIONS.thatsIt.id}
			class="mb-1.5 text-lg font-medium tracking-[-0.015em] sm:text-base"
		>
			{SVELTEKIT_INSTALLATION_SECTIONS.thatsIt.label}
		</h2>
		<p class="mb-4 leading-relaxed text-foreground-light sm:mb-3 sm:text-sm">
			Unexpected errors report from server hooks. HTTP is already instrumented for the runtime
			recorder. Production needs adapter-node. Serverless adapters are not supported.
		</p>
		<a
			class="inline-flex items-center gap-1 text-[0.9375rem] font-medium text-brand-link hover:underline sm:text-[13px]"
			href={getDocsPath('sveltekit', 'runtimeRecorderOverview')}
		>
			Tune the runtime recorder
		</a>
	</InstallationStep>
</ol>
