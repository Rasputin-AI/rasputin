<script lang="ts">
	import { SELF_HOST_SDK_SETUP } from '../lib/self-host-sdk-setup';

	type Sdk = (typeof SELF_HOST_SDK_SETUP)[number];

	type Props = {
		sdk: Sdk;
		active: boolean;
		onselect: () => void;
	};

	let { sdk, active, onselect }: Props = $props();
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
	id="self-host-sdk-tab-{sdk.id}"
	aria-selected={active}
	aria-controls="self-host-sdk-setup"
	tabindex={active ? 0 : -1}
	onclick={onselect}
>
	<img src={sdk.logoSrc} alt="" class="size-4 object-contain" aria-hidden="true" />
	{sdk.label}
</button>
