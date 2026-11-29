<script lang="ts">
	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();
</script>

<img
  alt="github logo"
  src="/logos/github-logo-black.svg"
  class={["dark:hidden", className].filter(Boolean).join(" ")}
  aria-hidden="true"
/>

<img
  alt="github logo"
  src="/logos/github-logo-white.svg"
  class={["hidden dark:block", className].filter(Boolean).join(" ")}
  aria-hidden="true"
/>
