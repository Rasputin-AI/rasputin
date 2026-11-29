<script lang="ts">
	import { FileTextSvg, TerminalSvg } from '~ui/lib/assets';
	import { LANDING_PAGE_CONNECT_AGENT_CLIENTS } from '../lib/landing-page-connect-agent';

	type Client = (typeof LANDING_PAGE_CONNECT_AGENT_CLIENTS)[number];

	type Props = {
		client: Client;
		active: boolean;
		onselect: () => void;
	};

	let { client, active, onselect }: Props = $props();

	const FallbackIcon = $derived(
		client.id === 'curl' ? TerminalSvg : client.id === 'prompt' ? FileTextSvg : undefined,
	);
</script>

<button
	type="button"
	class={[
		'flex shrink-0 cursor-pointer items-center gap-2 px-4 py-2.5 text-sm whitespace-nowrap',
		'transition-colors duration-200',
		'focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-link',
		active
			? 'font-medium text-foreground-default'
			: 'text-foreground-lighter hover:text-foreground-default',
	]}
	role="tab"
	id="connect-agent-tab-{client.id}"
	aria-selected={active}
	aria-controls="connect-agent-setup"
	tabindex={active ? 0 : -1}
	onclick={onselect}
>
	{#if client.logoSrc}
		<img
			src={client.logoSrc}
			alt=""
			class={['size-4 object-contain', client.invertLogo && 'invert dark:invert-0']}
			aria-hidden="true"
		/>
	{:else if FallbackIcon}
		<span aria-hidden="true">
			<FallbackIcon class="size-4" />
		</span>
	{/if}
	{client.label}
</button>
