<script lang="ts">
	import SveltekitConfigureFlyExample from './sveltekit-configure-fly-example.svelte';
	import SveltekitConfigureManual from './sveltekit-configure-manual.svelte';
	import SveltekitConfigurePlatformVariables from './sveltekit-configure-platform-variables.svelte';
</script>


<header class="mb-12 sm:mb-6">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Configure releases
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Make the git commit SHA available when Vite builds the app and when the Node adapter starts.
		Pass that same SHA to the plugin and to
		<code class="font-mono text-[0.875em]">node()</code>.
	</p>
</header>

<div
	class="mb-12 rounded-md border border-brand-300 bg-background-surface-100 px-5 py-4 sm:px-4 sm:py-3 sm:text-sm"
>
	<p class="m-0 leading-relaxed">
		<strong>Required:</strong> pass a full Git commit SHA as
		<code class="font-mono text-[0.875em]">release</code> to the Vite plugin during
		<code class="font-mono text-[0.875em]">vite build</code> and to
		<code class="font-mono text-[0.875em]">node()</code> at process start. If you omit it, the SDK
		does not send events. The project API key stays on the server.
	</p>
</div>

<div class="space-y-12">
	<SveltekitConfigurePlatformVariables />
	<SveltekitConfigureManual />
	<SveltekitConfigureFlyExample />
</div>
