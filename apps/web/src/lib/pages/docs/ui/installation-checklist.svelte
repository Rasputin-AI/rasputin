<script lang="ts">
	import { page } from '$app/state';
	import { deriveSdkClientCodeBlock, INSTALLATION_SECTIONS } from '../lib';
	import { getDocsLinkPlatform, getDocsPath, getDocsServerPlatform } from '../lib/docs-platform';
	import {
		deriveIntegrationLabel,
		derivePackageName,
		type PackageManager,
		packageManagers,
	} from '../lib/installation-package-managers';
	import DocsCodeBlock from './docs-code-block.svelte';
	import InstallationStep from './installation-step.svelte';

	let packageManager = $state<PackageManager>('npm');

	const serverPlatform = $derived(getDocsServerPlatform(page.url.pathname));
	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const selectedPackageManager = $derived(
		packageManagers.find((manager) => manager.id === packageManager)!,
	);
	const installation = $derived(
		`${selectedPackageManager.command} ${derivePackageName(serverPlatform)}`,
	);
	const initialization = $derived(deriveSdkClientCodeBlock(serverPlatform));
	const integrationLabel = $derived(deriveIntegrationLabel(linkPlatform));
</script>

<ol class="m-0 list-none p-0">
	<InstallationStep step={1}>
		<h2
			id={INSTALLATION_SECTIONS.installThePackage.id}
			class="mb-1.5 text-lg font-medium tracking-[-0.015em] sm:text-base"
		>
			{INSTALLATION_SECTIONS.installThePackage.label}
		</h2>
		<p class="mb-4 leading-relaxed text-foreground-light sm:mb-3 sm:text-sm">
			Add the {integrationLabel} SDK to your app.
			{#if linkPlatform === 'elysia'}
				The package also scopes HTTP when you register its plugin.
			{:else if linkPlatform === 'express'}
				Register <code class="font-mono text-[0.875em]">requestMiddleware</code> first, before
				parsers and routes. Register
				<code class="font-mono text-[0.875em]">errorMiddleware</code> after routes and before your
				final error handler.
			{:else if linkPlatform === 'fastify'}
				Register with <code class="font-mono text-[0.875em]">await app.register(plugin)</code> before
				routes and route plugins.
			{:else if linkPlatform === 'hono'}
				Register <code class="font-mono text-[0.875em]">app.use(middleware)</code> once, before other
				middleware and routes.
			{:else if linkPlatform === 'koa'}
				Register <code class="font-mono text-[0.875em]">app.use(middleware)</code> once, as the first
				middleware, before error handlers, body parsers and routes.
			{/if}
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
			id={INSTALLATION_SECTIONS.setYourRelease.id}
			class="mb-1.5 text-lg font-medium tracking-[-0.015em] sm:text-base"
		>
			{INSTALLATION_SECTIONS.setYourRelease.label}
		</h2>
		<p class="mb-4 leading-relaxed text-foreground-light sm:mb-3 sm:text-sm">
			Pass a Git commit SHA as <code class="font-mono text-[0.875em]">release</code>. On common hosts
			you can use the platform's existing variable instead of setting
			<code class="font-mono text-[0.875em]">RASPUTIN_RELEASE</code>.
		</p>
		<a
			class="inline-flex items-center gap-1 text-[0.9375rem] font-medium text-brand-link hover:underline sm:text-[13px]"
			href={getDocsPath(linkPlatform, 'configureReleases')}
		>
			How to set the release field
		</a>
	</InstallationStep>

	<InstallationStep step={3}>
		<h2
			id={INSTALLATION_SECTIONS.createYourClient.id}
			class="mb-1.5 text-lg font-medium tracking-[-0.015em] sm:text-base"
		>
			{INSTALLATION_SECTIONS.createYourClient.label}
		</h2>
		<p class="mb-4 leading-relaxed text-foreground-light sm:mb-3 sm:text-sm">
			Initialize Rasputin once when your app starts.
		</p>
		<DocsCodeBlock code={initialization} language="typescript" copyLabel="Copy client code" />
	</InstallationStep>

	<InstallationStep step={4} last>
		<h2
			id={INSTALLATION_SECTIONS.thatsIt.id}
			class="mb-1.5 text-lg font-medium tracking-[-0.015em] sm:text-base"
		>
			{INSTALLATION_SECTIONS.thatsIt.label}
		</h2>
		<p class="mb-4 leading-relaxed text-foreground-light sm:mb-3 sm:text-sm">
			Uncaught errors will report on a long-running Node or Bun process.
		</p>
		<a
			class="inline-flex items-center gap-1 text-[0.9375rem] font-medium text-brand-link hover:underline sm:text-[13px]"
			href={getDocsPath(linkPlatform, 'runtimeRecorderOverview')}
		>
			Set up the runtime recorder
		</a>
	</InstallationStep>
</ol>
