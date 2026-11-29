<script lang="ts">
	import { SECURITY_COMPLIANCE_SECTIONS } from '../lib';
</script>

<header class="mb-12">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Compliance
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		How Rasputin processes your data, and which third parties it sends work to.
	</p>
</header>

<div class="space-y-12">
	<section aria-labelledby={SECURITY_COMPLIANCE_SECTIONS.privacy.id}>
		<h2
			id={SECURITY_COMPLIANCE_SECTIONS.privacy.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SECURITY_COMPLIANCE_SECTIONS.privacy.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Rasputin is a data processor: we handle your telemetry on your instructions, to provide the
			service, and for no other purpose. We do not use it to train models.
		</p>
	</section>

	<section aria-labelledby={SECURITY_COMPLIANCE_SECTIONS.subprocessors.id}>
		<h2
			id={SECURITY_COMPLIANCE_SECTIONS.subprocessors.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SECURITY_COMPLIANCE_SECTIONS.subprocessors.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Investigations and error grouping call third-party LLM providers under zero data retention.
			Those providers do not train on your content and do not keep it after the request.
		</p>
	</section>
</div>
