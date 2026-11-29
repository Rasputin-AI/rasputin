<script lang="ts">
	interface Props {
		label?: string;
		classes?: {
			container?: string;
			label?: string;
			dividerLine?: string;
			labelText?: string;
		};
	}

	let { label = 'or', classes = {} }: Props = $props();
</script>

<div class="{classes.container} my-8 flex items-center gap-3">
  <div
    class="{classes.dividerLine} flex-1 border-t border-border-muted"
    aria-hidden="true"
  ></div>
  <span
    class="{classes.labelText} shrink-0 text-xs tracking-code text-foreground-lighter uppercase"
  >
    {label}
  </span>
  <div
    class="{classes.dividerLine} flex-1 border-t border-border-muted"
    aria-hidden="true"
  ></div>
</div>
