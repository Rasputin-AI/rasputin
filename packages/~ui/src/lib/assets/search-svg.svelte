<script lang="ts">
	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	width="1em"
	height="1em"
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	class={className}
	><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path
		d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"
	/><path d="M21 21l-6 -6" /></svg
>
