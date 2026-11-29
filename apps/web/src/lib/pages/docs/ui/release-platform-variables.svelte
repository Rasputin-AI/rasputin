<script lang="ts">
	import { RELEASE_SETUP_SECTIONS } from '../lib';
	import {
		platformReleaseExample,
		platformReleaseVariables,
	} from '../lib/release-platform-variables';
	import { DocsCodeBlock } from '.';
</script>

<section aria-labelledby={RELEASE_SETUP_SECTIONS.platformVariables.id}>
	<h2
		id={RELEASE_SETUP_SECTIONS.platformVariables.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RELEASE_SETUP_SECTIONS.platformVariables.label}
	</h2>
	<p class="mb-5 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		If you deploy on one of these platforms, pass that platform's variable as
		<code class="font-mono text-[0.875em]">release</code> instead of setting
		<code class="font-mono text-[0.875em]">RASPUTIN_RELEASE</code>. Rasputin does not read these
		variables for you.
	</p>

	<div class="mb-6 overflow-x-auto rounded-md border border-border-default">
		<table class="w-full min-w-136 border-collapse text-left text-sm">
			<thead class="bg-background-alternative text-foreground-light">
				<tr>
					<th class="px-4 py-3 font-medium">Platform</th>
					<th class="px-4 py-3 font-medium">Runtime variable</th>
				</tr>
			</thead>
			<tbody>
				{#each platformReleaseVariables as [platform, variable] (platform)}
					<tr class="border-t border-border-default">
						<td class="px-4 py-3">{platform}</td>
						<td class="px-4 py-3 text-xs"><code class="font-mono">{variable}</code></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<DocsCodeBlock
		code={platformReleaseExample}
		language="typescript"
		copyLabel="Copy platform release example"
	/>
</section>
