<script lang="ts">
	import { ROUTES } from '~core/constants';
	import { isMobile } from '~utils/platform-info';
	import { MCP_SECTIONS } from '../lib';
	import { mcpCapabilities, mcpClientGuides, mcpConnectPrompt } from '../lib/mcp-content';
	import DocsCopyPromptButton from './docs-copy-prompt-button.svelte';
	import McpConnectClient from './mcp-connect-client.svelte';
</script>

<header class="mb-12">
	<h1
		class="mb-3 flex items-center justify-between gap-2 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl"
	>
		MCP
		{#if !isMobile}
			<DocsCopyPromptButton
				prompt={mcpConnectPrompt}
				label="Copy setup prompt"
				copiedLabel="Setup prompt copied"
			/>
		{/if}
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Point Cursor, Claude, Codex, OpenCode, or Antigravity at Rasputin. The first connection opens a browser
		so you can sign in. There is no API key. After that, the agent can inspect errors, metrics, recordings,
		and investigations, and start Capture for matching executions.
	</p>
	{#if isMobile}
		<DocsCopyPromptButton
			class="mt-3"
			prompt={mcpConnectPrompt}
			label="Copy setup prompt"
			copiedLabel="Setup prompt copied"
		/>
	{/if}
</header>

<section class="mb-12" aria-labelledby={MCP_SECTIONS.whatTheAgentCanDo.id}>
	<h2
		id={MCP_SECTIONS.whatTheAgentCanDo.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{MCP_SECTIONS.whatTheAgentCanDo.label}
	</h2>
	<p class="mb-5 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		The agent only sees projects you already have access to. Install an
		<a class="font-medium text-brand-link hover:underline" href={ROUTES.web.documentation.sdks.root}>SDK</a>
		first so there is production data to inspect.
	</p>
	<div class="mb-5 flex max-w-2xl flex-col gap-3">
		{#each mcpCapabilities as item (item.title)}
			<p class="m-0 text-sm leading-relaxed text-foreground-light">
				<span class="font-medium text-foreground-default">{item.title}.</span>
				{item.description}
			</p>
		{/each}
	</div>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Read covers organizations, projects, errors, recordings, investigations, and metrics. Write
		starts Capture for matching executions. Approve staying connected if you want the agent to keep
		access after you close it.
	</p>
</section>

{#each mcpClientGuides as client (client.id)}
	<McpConnectClient {client} />
{/each}
