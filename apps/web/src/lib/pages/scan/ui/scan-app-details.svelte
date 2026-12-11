<script lang="ts">
	import { getDocsPath } from '$lib/pages/docs/lib/docs-platform';
	import DocsCopyPromptButton from '$lib/pages/docs/ui/docs-copy-prompt-button.svelte';
	import { ROUTES } from '~core/constants';
	import type { RepoScanPage } from '~core/data-types';
	import { buildSetupPrompt } from '../lib/build-setup-prompt';
	import { describeRecordable, formatCount, reasonsFor, type ScanApp } from '../lib/describe-scan';

	interface Props {
		scan: RepoScanPage;
		app: ScanApp;
	}

	let { scan, app }: Props = $props();

	const prompt = $derived(app.setup ? buildSetupPrompt(scan, app, app.setup) : '');
</script>

<div
	class="max-w-2xl space-y-7 pt-1 pb-6 pl-21 text-sm leading-relaxed text-foreground-light sm:pl-0"
>
	{#if app.setup}
		{#if app.functions}
			<section>
				<h4 class="mb-1.5 font-medium text-foreground-default">Functions</h4>
				<p>
					We scanned <code class="font-mono text-[0.875em]">{app.sourceRoots.join(', ')}</code>
					and found {formatCount(app.functions.total)} functions. Rasputin can record
					{describeRecordable(app.functions)}, so when something fails you can see what they did.
				</p>
			</section>
		{/if}

		<section>
			<h4 class="mb-1.5 font-medium text-foreground-default">Setup</h4>
			<ol class="list-decimal space-y-4 pl-4">
				<li>
					Create a free Rasputin project and copy its DSN and project API key.
					<a
						class="font-medium text-brand-link hover:underline"
						href="{ROUTES.web.auth}?mode=sign-up">Create a project</a
					>
				</li>
				<li>
					Give your coding agent this prompt (it only covers
					<code class="font-mono text-[0.875em]">{app.path}</code>), or follow the setup guide
					yourself.
					<div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
						<DocsCopyPromptButton {prompt} label="Copy prompt" copiedLabel="Prompt copied" />
						<a
							class="font-medium text-brand-link hover:underline"
							href={getDocsPath(app.setup.integration, 'installation')}>Full setup guide</a
						>
					</div>
				</li>
			</ol>
		</section>
	{:else}
		<section>
			<h4 class="mb-1.5 font-medium text-foreground-default">Why it isn't supported</h4>
			<ul class="space-y-1">
				{#each reasonsFor(app) as reason (reason)}
					<li>{reason}</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>
