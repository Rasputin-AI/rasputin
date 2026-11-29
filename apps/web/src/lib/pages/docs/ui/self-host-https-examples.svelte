<script lang="ts">
	import {
		caddyHttpsSetupUrl,
		nginxProxySetupUrl,
		selfHostCaddyfile,
		selfHostNginxConfig,
	} from '../lib/self-host-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import SelfHostDisclosure from './self-host-disclosure.svelte';
</script>

<SelfHostDisclosure title="Caddy example">
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		With DNS configured and ports 80 and 443 open, Caddy can obtain and renew certificates for
		these hostnames.
		<a
			class="font-medium text-brand-link hover:underline"
			href={caddyHttpsSetupUrl}
			target="_blank"
			rel="noopener noreferrer"
		>Caddy HTTPS setup</a>
	</p>
	<DocsCodeBlock code={selfHostCaddyfile} language="caddyfile" copyLabel="Copy Caddyfile" />
</SelfHostDisclosure>

<SelfHostDisclosure title="Nginx example">
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Use a TLS certificate that covers all three hostnames and set the certificate and key paths.
		Run <code>nginx -t</code> before reloading.
		<a
			class="font-medium text-brand-link hover:underline"
			href={nginxProxySetupUrl}
			target="_blank"
			rel="noopener noreferrer"
		>Nginx reverse proxy reference</a>
	</p>
	<DocsCodeBlock
		code={selfHostNginxConfig}
		language="nginx"
		copyLabel="Copy Nginx configuration"
	/>
</SelfHostDisclosure>
