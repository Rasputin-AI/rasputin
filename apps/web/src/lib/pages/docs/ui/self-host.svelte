<script lang="ts">
	import SupportEmailLink from '$lib/shared/support-contact/support-email-link.svelte';
	import { SELF_HOST_SECTIONS } from '../lib';
	import SelfHostOperate from './self-host-operate.svelte';
	import SelfHostSection from './self-host-section.svelte';
	import SelfHostSetup from './self-host-setup.svelte';
</script>

<header class="mb-12">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Self-host Rasputin
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Learn how to configure and deploy Rasputin with Docker.
	</p>
</header>

<SelfHostSetup />
<SelfHostOperate />
<SelfHostSection section={SELF_HOST_SECTIONS.contact}>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		If you have questions, email <SupportEmailLink />.
	</p>
</SelfHostSection>
