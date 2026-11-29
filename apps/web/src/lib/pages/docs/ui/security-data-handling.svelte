<script lang="ts">
	import { SECURITY_DATA_HANDLING_SECTIONS } from '../lib';
</script>

<header class="mb-12">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Data handling
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		What happens to telemetry after it leaves your app: encryption, how we use it, and the LLM
		providers that never keep it.
	</p>
</header>

<div class="space-y-12">
	<section aria-labelledby={SECURITY_DATA_HANDLING_SECTIONS.encryption.id}>
		<h2
			id={SECURITY_DATA_HANDLING_SECTIONS.encryption.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SECURITY_DATA_HANDLING_SECTIONS.encryption.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			The SDK sends events to Rasputin over HTTPS. Traffic from your app to our API is encrypted
			with TLS.
		</p>
	</section>

	<section aria-labelledby={SECURITY_DATA_HANDLING_SECTIONS.howYourDataIsUsed.id}>
		<h2
			id={SECURITY_DATA_HANDLING_SECTIONS.howYourDataIsUsed.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SECURITY_DATA_HANDLING_SECTIONS.howYourDataIsUsed.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			We process what you send only to provide the product: grouping errors, showing them in your
			project, and investigating when you ask. Your data stays in your organization. Other customers
			cannot see it.
		</p>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			We do not sell your data. We do not use it to train models, ours or anyone else's.
		</p>
	</section>

	<section aria-labelledby={SECURITY_DATA_HANDLING_SECTIONS.languageModels.id}>
		<h2
			id={SECURITY_DATA_HANDLING_SECTIONS.languageModels.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SECURITY_DATA_HANDLING_SECTIONS.languageModels.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Investigations and error grouping call third-party LLM APIs under zero data retention. Those
			providers do not train on your content and do not keep it after the request.
		</p>
	</section>
</div>
