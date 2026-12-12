<script lang="ts">
	import { page } from '$app/state';
	import { EXECUTIONS_SECTIONS } from '../lib';
	import { getDocsServerPlatform } from '../lib/docs-platform';
	import {
		deriveHttpScopeExample,
		elysiaPluginChainExample,
		expressMiddlewareChainExample,
		fastifyPluginChainExample,
		honoMiddlewareChainExample,
		koaMiddlewareChainExample,
	} from '../lib/runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';

	const platform = $derived(getDocsServerPlatform(page.url.pathname));
	const httpExample = $derived(deriveHttpScopeExample(platform));
</script>

<section aria-labelledby={EXECUTIONS_SECTIONS.httpRequests.id}>
	<h2
		id={EXECUTIONS_SECTIONS.httpRequests.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{EXECUTIONS_SECTIONS.httpRequests.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		{#if platform === 'elysia'}
			Register the plugin before everything else. It scopes every request for you:
		{:else if platform === 'express'}
			Register <code class="font-mono text-[0.875em]">requestMiddleware</code> before parsers and
			routes, and <code class="font-mono text-[0.875em]">errorMiddleware</code> before your own error
			handler. Every request is scoped for you:
		{:else if platform === 'fastify'}
			Register the plugin before routes and route plugins. It scopes every request for you:
		{:else if platform === 'hono'}
			Register the middleware once, before other middleware and routes. It scopes every request for
			you:
		{:else if platform === 'koa'}
			Register the middleware once, as the first middleware, before error handlers, body parsers and
			routes. It scopes every request for you:
		{:else}
			There's no built-in HTTP wrapper here, so scope each request yourself:
		{/if}
	</p>
	{#if platform === 'elysia'}
		<DocsCodeBlock
			code={elysiaPluginChainExample}
			language="typescript"
			copyLabel="Copy Elysia plugin order example"
		/>
	{:else if platform === 'express'}
		<DocsCodeBlock
			code={expressMiddlewareChainExample}
			language="typescript"
			copyLabel="Copy Express middleware order example"
		/>
	{:else if platform === 'fastify'}
		<DocsCodeBlock
			code={fastifyPluginChainExample}
			language="typescript"
			copyLabel="Copy Fastify plugin order example"
		/>
	{:else if platform === 'hono'}
		<DocsCodeBlock
			code={honoMiddlewareChainExample}
			language="typescript"
			copyLabel="Copy Hono middleware order example"
		/>
	{:else if platform === 'koa'}
		<DocsCodeBlock
			code={koaMiddlewareChainExample}
			language="typescript"
			copyLabel="Copy Koa middleware order example"
		/>
	{:else}
		<DocsCodeBlock code={httpExample} language="typescript" copyLabel="Copy HTTP scope example" />
	{/if}
	{#if platform !== 'node'}
		<p class="mt-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Don't wrap routes yourself, or each request is recorded twice.
			{#if platform === 'hono'}
				Request and response bodies aren't read.
			{:else if platform === 'elysia'}
				A body Elysia has already parsed is saved as the execution's input. Headers aren't read.
			{:else if platform === 'koa'}
				A body your Koa body parser has already read is saved as the execution's input.
			{:else if platform === 'express'}
				A body Express has already parsed is saved as the execution's input.
			{:else}
				A body Fastify has already parsed is saved as the execution's input.
			{/if}
		</p>
	{/if}
</section>
