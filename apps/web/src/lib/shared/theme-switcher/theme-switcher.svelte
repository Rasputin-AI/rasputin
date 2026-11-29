<script lang="ts">
	import { mode, setMode } from 'mode-watcher';
	import { MoonSvg, SunSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';

	interface Props {
		class?: string;
		iconClass?: string;
	}

	let { class: className, iconClass }: Props = $props();

	const toggleTheme = () => {
		setMode(mode.current === 'light' ? 'dark' : 'light');
	};

	const ariaLabel = $derived(
		mode.current === 'light' ? 'Switch to dark mode' : 'Switch to light mode',
	);
</script>

<Button class="{className} p-2!" square sm aria-label={ariaLabel} onclick={toggleTheme}>
	{#if mode.current === 'light'}
		<SunSvg class="{iconClass} size-3.5" />
	{:else}
		<MoonSvg class="{iconClass} size-3.5" />
	{/if}
</Button>
