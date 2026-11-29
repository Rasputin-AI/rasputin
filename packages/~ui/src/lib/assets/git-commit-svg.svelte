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
    d="M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"
  /><path d="M12 3l0 6" /><path d="M12 15l0 6" /></svg
>
