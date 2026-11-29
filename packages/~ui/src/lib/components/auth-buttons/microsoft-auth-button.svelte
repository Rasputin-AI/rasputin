<script lang="ts">
	import { MicrosoftLogoSvg } from '~ui/lib/assets';

	interface Props {
		disabled?: boolean;
		onclick: () => void;
	}

	let { disabled = false, onclick }: Props = $props();
</script>

<button
	type="button"
	{disabled}
	{onclick}
	class="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-sm border border-border-strong hover:border-border-stronger bg-background-surface-100 px-4 py-2.5 text-sm font-medium text-foreground-light hover:text-foreground-default transition-colors focus:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:transition-none"
>
	<MicrosoftLogoSvg class="size-4.5 shrink-0" />
	Continue with Microsoft
</button>
