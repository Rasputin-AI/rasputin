<script lang="ts">
	import { SELF_HOST_SECTIONS } from '../lib';
	import {
		selfHostComposeUp,
		selfHostCreateOwner,
		selfHostHealthChecks,
		selfHostUpgradeCommands,
	} from '../lib/self-host-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import SelfHostSection from './self-host-section.svelte';
	import SelfHostSendTelemetry from './self-host-send-telemetry.svelte';
</script>

<SelfHostSection section={SELF_HOST_SECTIONS.startAndCreateAccount}>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Run these commands in Bash from the Rasputin checkout. Define <code>compose</code> again
		in any new shell.
	</p>
	<DocsCodeBlock
		code={selfHostComposeUp}
		language="bash"
		copyLabel="Copy Compose commands"
		class="mb-4"
	/>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		<code>compose ps -a</code> shows which containers are running and which setup jobs have
		finished. Look for <code>migrate</code> to show <code>Exited (0)</code> and
		<code>web</code>, <code>api</code>, and <code>worker</code> to be running.
		The two <code>curl</code> commands check that the dashboard and API respond through
		your HTTPS proxy. Both should print HTTP 200 before you create your account.
	</p>
	<DocsCodeBlock
		code={selfHostHealthChecks}
		language="bash"
		copyLabel="Copy health checks"
		class="mb-4"
	/>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Replace <code>you@example.com</code> with your email. Enter your password at the hidden
		<code>Owner password</code> prompt and save it in your password manager. The command
		creates the first account only.
	</p>
	<DocsCodeBlock
		code={selfHostCreateOwner}
		language="bash"
		copyLabel="Copy owner commands"
		class="mb-4"
	/>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Open your dashboard at <code>https://app.example.com</code>, sign in, and use
		<span class="font-medium text-foreground-default">Connect GitHub</span> to install your App on
		the repositories you want to use.
	</p>
</SelfHostSection>

<SelfHostSendTelemetry />

<SelfHostSection section={SELF_HOST_SECTIONS.upgrade}>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Before upgrading, back up PostgreSQL, object storage, and <code>.env.self-hosted</code>.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Read the target release notes, then run the upgrade with the same Compose project, volumes,
		and public URLs.
	</p>
	<DocsCodeBlock
		code={selfHostUpgradeCommands}
		language="bash"
		copyLabel="Copy upgrade commands"
		class="mb-4"
	/>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		After the migration succeeds, check that existing data loads and new telemetry arrives.
	</p>
</SelfHostSection>
