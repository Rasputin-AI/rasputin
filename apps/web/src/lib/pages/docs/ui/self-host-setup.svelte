<script lang="ts">
	import { SELF_HOST_SECTIONS } from '../lib';
	import {
		githubAppRegistrationUrl,
		selfHostCloneCommands,
		selfHostPublicUrls,
		typesafeAiQuickstartUrl,
		vercelAiGatewayKeysUrl,
	} from '../lib/self-host-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import SelfHostGithubSettingsTable from './self-host-github-settings-table.svelte';
	import SelfHostHttpsExamples from './self-host-https-examples.svelte';
	import SelfHostSection from './self-host-section.svelte';
</script>

<SelfHostSection section={SELF_HOST_SECTIONS.beforeYouStart}>
	<ul class="max-w-2xl list-disc space-y-2 pl-5 leading-relaxed text-foreground-light sm:text-sm">
		<li>A Linux x86-64 server with Docker Compose v2, Git, curl, and OpenSSL.</li>
		<li>Three DNS names pointing to your server for the dashboard, API, and uploaded assets.</li>
		<li>
			A GitHub account or organization where you can register a GitHub App, plus API keys for Vercel
			AI Gateway and TypeSafe AI.
			<a
				class="font-medium text-brand-link hover:underline"
				href={vercelAiGatewayKeysUrl}
				target="_blank"
				rel="noopener noreferrer"
			>Vercel AI Gateway keys</a>
			·
			<a
				class="font-medium text-brand-link hover:underline"
				href={typesafeAiQuickstartUrl}
				target="_blank"
				rel="noopener noreferrer"
			>TypeSafe AI quickstart</a>
		</li>
	</ul>
</SelfHostSection>

<SelfHostSection section={SELF_HOST_SECTIONS.responsibilities}>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Rasputin provides the Docker Compose configuration and database migrations. When you
		self-host, you are responsible for:
	</p>
	<ul class="max-w-2xl list-disc space-y-2 pl-5 leading-relaxed text-foreground-light sm:text-sm">
		<li>Server provisioning and maintenance</li>
		<li>DNS, HTTPS, and reverse-proxy configuration</li>
		<li>Secrets, GitHub App credentials, and AI provider keys</li>
		<li>Keeping the OS, Docker, and Rasputin up to date</li>
		<li>PostgreSQL, Redis, and object storage</li>
		<li>Backups and disaster recovery</li>
		<li>Monitoring and uptime</li>
	</ul>
</SelfHostSection>

<SelfHostSection section={SELF_HOST_SECTIONS.downloadAndConfigure}>
	<DocsCodeBlock
		code={selfHostCloneCommands}
		language="bash"
		copyLabel="Copy clone commands"
		class="mb-4"
	/>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		In <code>.env.self-hosted</code>, replace each value starting with <code>replace-with-</code>.
		Use <code>openssl rand -hex 32</code> to generate a different secret for each.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Set <code>AI_GATEWAY_API_KEY</code> and <code>TYPESAFE_AI_API_KEY</code> for error grouping and
		triage. Both are required at startup.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Replace the example hostnames throughout the guide with your own. Use a subdomain of the
		dashboard hostname for the API, such as <code>api.app.example.com</code> under
		<code>app.example.com</code>, so sign-in cookies work across both.
	</p>
	<DocsCodeBlock
		code={selfHostPublicUrls}
		language="dotenv"
		copyLabel="Copy public URLs"
		class="mb-4"
	/>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Keep <code>.env.self-hosted</code> private. For team invitations and verification emails, you can
		also set <code>RESEND_API_KEY</code> and <code>RESEND_FROM</code>.
	</p>
</SelfHostSection>

<SelfHostSection section={SELF_HOST_SECTIONS.setUpHttps}>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Serve all three hostnames over HTTPS with a reverse proxy such as Caddy or Nginx on the server.
		Forward each hostname to its local Compose port.
	</p>
	<ul class="mb-4 list-disc space-y-2 pl-5 text-foreground-light sm:text-sm">
		<li>Dashboard <code>app.example.com</code> → <code>127.0.0.1:5173</code></li>
		<li>API <code>api.app.example.com</code> → <code>127.0.0.1:3000</code></li>
		<li>Assets <code>assets.app.example.com</code> → <code>127.0.0.1:9000</code></li>
	</ul>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Keep the Compose ports on loopback and let the proxy handle public traffic.
	</p>
	<SelfHostHttpsExamples />
</SelfHostSection>

<SelfHostSection section={SELF_HOST_SECTIONS.createGithubApp}>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Register a GitHub App under the account or organization that owns your repositories.
		<a
			class="font-medium text-brand-link hover:underline"
			href={githubAppRegistrationUrl}
			target="_blank"
			rel="noopener noreferrer"
		>Register a GitHub App</a>
	</p>
	<SelfHostGithubSettingsTable />
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Generate a private key in GitHub and fill in the <code>GITHUB_*</code> credentials in
		<code>.env.self-hosted</code>. Use the quoted <code>\n</code> format shown in the example file
		for the private key.
	</p>
</SelfHostSection>
