<script lang="ts">
	import { mode, toggleMode } from 'mode-watcher';
	import { MoonSvg, SunSvg } from '../assets';
	import Button from './button.svelte';
</script>

<Button square onclick={toggleMode}>
	{#if mode.current === 'light'}
		<SunSvg />
	{:else}
		<MoonSvg />
	{/if}
</Button>
