<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_SETUP_SECTIONS } from '../lib';
	import { getDocsServerPlatform } from '../lib/docs-platform';
	import {
		deriveHttpScopeExample,
		elysiaPluginChainExample,
		expressMiddlewareChainExample,
		fastifyPluginChainExample,
		honoMiddlewareChainExample,
	} from '../lib/runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';

	const platform = $derived(getDocsServerPlatform(page.url.pathname));
	const httpExample = $derived(deriveHttpScopeExample(platform));
	const httpScopeCall = "execution.createScope({ kind: 'http', … })";
</script>

<div aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.httpRequests.id}>
	<h3 id={RUNTIME_RECORDER_SETUP_SECTIONS.httpRequests.id} class="mb-2 text-base font-medium">
		{RUNTIME_RECORDER_SETUP_SECTIONS.httpRequests.label}
	</h3>
	{#if platform === 'elysia'}
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Put <code class="font-mono text-[0.875em]">.use(plugin)</code> first in your Elysia chain:
		</p>
		<DocsCodeBlock
			code={elysiaPluginChainExample}
			language="typescript"
			copyLabel="Copy Elysia plugin order example"
		/>
		<p class="mt-4 mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			The plugin calls <code class="font-mono text-[0.875em]">{httpScopeCall}</code> once per
			request, so handlers and
			<code class="font-mono text-[0.875em]">onError</code> already run inside that execution. Do not
			wrap routes yourself. Nested scopes duplicate recordings.
		</p>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			When Elysia has already parsed a request body, the plugin snapshots it as execution
			<code class="font-mono text-[0.875em]">input</code> before the handler runs. It does not
			read headers, and it does not parse a body the handler still reads from
			<code class="font-mono text-[0.875em]">request</code>.
		</p>
	{:else if platform === 'express'}
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Register <code class="font-mono text-[0.875em]">requestMiddleware</code> first, then parsers
			and routes, then <code class="font-mono text-[0.875em]">errorMiddleware</code>, then your own
			error handler:
		</p>
		<DocsCodeBlock
			code={expressMiddlewareChainExample}
			language="typescript"
			copyLabel="Copy Express middleware order example"
		/>
		<p class="mt-4 mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			The request middleware calls <code class="font-mono text-[0.875em]">{httpScopeCall}</code> once
			per request, so handlers and error middleware already run inside that execution. Do not wrap
			routes yourself. Nested scopes duplicate recordings.
		</p>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			When Express has already parsed a request body, the middleware snapshots it as execution
			<code class="font-mono text-[0.875em]">input</code> when the response finishes. It does not
			parse the body itself.
		</p>
	{:else if platform === 'fastify'}
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Register the plugin first with
			<code class="font-mono text-[0.875em]">await app.register(plugin)</code>, before routes and
			route plugins:
		</p>
		<DocsCodeBlock
			code={fastifyPluginChainExample}
			language="typescript"
			copyLabel="Copy Fastify plugin order example"
		/>
		<p class="mt-4 mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			The plugin calls <code class="font-mono text-[0.875em]">{httpScopeCall}</code> once per
			request, so handlers and error handlers already run inside that execution. Do not wrap routes
			yourself. Nested scopes duplicate recordings.
		</p>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			When Fastify has already parsed a request body, the plugin snapshots it as execution
			<code class="font-mono text-[0.875em]">input</code> when the response finishes. It does not
			parse the body itself.
		</p>
	{:else if platform === 'hono'}
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Register <code class="font-mono text-[0.875em]">middleware</code> once, before other middleware
			and routes:
		</p>
		<DocsCodeBlock
			code={honoMiddlewareChainExample}
			language="typescript"
			copyLabel="Copy Hono middleware order example"
		/>
		<p class="mt-4 mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			The middleware calls <code class="font-mono text-[0.875em]">{httpScopeCall}</code> once per
			request, so handlers and
			<code class="font-mono text-[0.875em]">onError</code> already run inside that execution. Do not
			wrap routes yourself. Nested scopes duplicate recordings.
		</p>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			It does not read the request or response body. Handlers can still call
			<code class="font-mono text-[0.875em]">c.req.json()</code>.
		</p>
	{:else}
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Node and Bun have no built-in HTTP wrapper. Scope each request in your middleware:
		</p>
		<DocsCodeBlock code={httpExample} language="typescript" copyLabel="Copy HTTP scope example" />
	{/if}
</div>
