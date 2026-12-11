<script lang="ts">
	import { ROUTES } from '~core/constants';
	import { SDKS_SECTIONS } from '../lib';
	import DocsPlatformPicker from './docs-platform-picker.svelte';
</script>

<header class="mb-12">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">SDKs</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Rasputin provides code-level observability that makes it easy to diagnose production issues and
		learn continuously about your application. Data is captured by using an SDK within your
		application's runtime.
	</p>
</header>

<section aria-labelledby={SDKS_SECTIONS.chooseYourSDK.id}>
	<h2
		id={SDKS_SECTIONS.chooseYourSDK.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{SDKS_SECTIONS.chooseYourSDK.label}
	</h2>
	<DocsPlatformPicker />
	<p class="mt-6 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Not sure your setup works?
		<a
			class="font-medium text-brand-link hover:underline"
			href={ROUTES.web.documentation.sdks.compatibility}>Check compatibility</a
		>.
	</p>
</section>
