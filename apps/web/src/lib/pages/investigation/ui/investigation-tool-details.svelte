<script lang="ts">
	import type { InvestigationTool } from '../lib/get-investigation-tool';
	import InvestigationCode from './investigation-code.svelte';

	interface Props {
		tool: InvestigationTool;
	}

	let { tool }: Props = $props();
</script>

{#if tool.kind === 'command'}
	<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-lighter">
		<span>Command</span>
		{#if tool.exit !== null || tool.status === 'error'}
			<span class={tool.status === 'error' ? 'text-error' : 'text-pill-success-fg'}>
				{tool.status === 'error' ? 'Failed' : 'Succeeded'}
			</span>
		{/if}
	</div>
	{#if tool.command}
		<InvestigationCode text={tool.command} language="bash" />
	{/if}
	{#if tool.output}
		<p class="text-xs text-foreground-lighter">Output</p>
		<InvestigationCode text={tool.output} diff={/^diff --git/m.test(tool.output)} />
	{/if}
{:else if tool.kind === 'patch'}
	{#if tool.files.length}
		{#each tool.files as file, index (index)}
			<div class="space-y-2">
				<div class="flex items-center justify-between gap-3 text-xs">
					<span class="min-w-0 break-all font-mono text-foreground-light">{file.path}</span>
					<span class="flex shrink-0 gap-2 font-mono">
						{#if file.additions !== null}
							<span class="text-pill-success-fg">+{file.additions}</span>
						{/if}
						{#if file.deletions !== null}
							<span class="text-error">−{file.deletions}</span>
						{/if}
					</span>
				</div>
				{#if file.patch}
					<InvestigationCode text={file.patch} path={file.path} diff />
				{/if}
			</div>
		{/each}
	{:else if tool.patch}
		<InvestigationCode text={tool.patch} path={tool.subject} diff />
	{:else if typeof tool.input.content === 'string'}
		<InvestigationCode text={tool.input.content} path={tool.subject} />
	{:else if tool.output}
		<InvestigationCode text={tool.output} />
	{/if}
{:else if tool.kind === 'file' && typeof tool.display.text === 'string'}
	{#if typeof tool.display.lineStart === 'number'}
		<p class="text-xs text-foreground-lighter">
			Lines {tool.display.lineStart}–{String(tool.display.lineEnd ?? tool.display.lineStart)}
		</p>
	{/if}
	{#if tool.display.text}
		<InvestigationCode text={tool.display.text} path={tool.subject} />
	{:else}
		<p class="text-xs text-foreground-lighter">Empty file.</p>
	{/if}
{:else if tool.kind === 'search'}
	{#if typeof tool.input.path === 'string' && !/^\/repo\/?$/.test(tool.input.path)}
		<p class="break-all text-xs text-foreground-lighter">
			In {tool.input.path.replace(/^\/repo\/?/, '') || '/repo'}
		</p>
	{/if}
	{#if tool.output}
		<InvestigationCode text={tool.output} />
	{/if}
{:else}
	{#if Object.keys(tool.input).length}
		<details class="text-xs text-foreground-lighter">
			<summary class="cursor-pointer">Arguments</summary>
			<div class="pt-2">
				<InvestigationCode text={JSON.stringify(tool.input, null, 2)} language="json" />
			</div>
		</details>
	{/if}
	{#if tool.output}
		<InvestigationCode text={tool.output} />
	{/if}
{/if}

{#if tool.error}
	<p class="whitespace-pre-wrap wrap-break-word text-xs text-error" role="alert">{tool.error}</p>
{:else if tool.running && !tool.output}
	<p class="text-xs text-foreground-lighter">Waiting for results…</p>
{/if}

{#if tool.metadata.truncated === true || tool.display.truncated === true}
	<p class="text-xs text-foreground-lighter">The agent received a truncated result.</p>
{/if}
