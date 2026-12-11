<script lang="ts">
	import { ROUTES } from '~core/constants';
	import { SELF_HOST_SECTIONS } from '../lib';
	import SelfHostSdkSetupPanel from './self-host-sdk-setup-panel.svelte';
	import SelfHostSection from './self-host-section.svelte';
</script>

<SelfHostSection section={SELF_HOST_SECTIONS.sendFirstTelemetry}>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Create a Rasputin project and install the SDK for your framework.
		<a
			class="font-medium text-brand-link hover:underline"
			href={ROUTES.web.documentation.sdks.root}
			target="_blank"
			rel="noopener noreferrer"
		>SDK setup</a>
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		The recommended SDK version for this self-hosted release is <code>1.1.0</code>.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		The DSN points the SDK at your server. Use <code>apiUrl</code> for an explicit override.
		For build-time manifest uploads, set <code>RASPUTIN_API_URL=https://api.app.example.com</code>.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Copy <code>RASPUTIN_DSN</code> and <code>RASPUTIN_PROJECT_API_KEY</code> from the project
		settings. Use the deployed app's commit SHA for <code>RASPUTIN_RELEASE</code>.
	</p>
	<SelfHostSdkSetupPanel />
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Deploy your app, call an instrumented route, and check <strong>Executions</strong> and
		<strong>Functions</strong> in the matching project and environment.
		To connect an MCP client, use <code>https://api.app.example.com/mcp</code>.
		<a
			class="font-medium text-brand-link hover:underline"
			href={ROUTES.web.documentation.mcp}
			target="_blank"
			rel="noopener noreferrer"
		>Connect an MCP client</a>
	</p>
</SelfHostSection>
