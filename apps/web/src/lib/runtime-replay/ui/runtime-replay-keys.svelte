<script lang="ts">
	import {
		ArrowNarrowDownSvg,
		ArrowNarrowLeftSvg,
		ArrowNarrowRightSvg,
		ArrowNarrowUpSvg,
	} from '~ui/lib/assets';
</script>

<footer
	class="flex items-center gap-4 border-t border-border-default bg-background-default px-4 py-1.5 text-[11px] text-foreground-lighter"
>
	<span class="flex items-center gap-3 sm:hidden">
		<span class="inline-flex items-center gap-1">
			<span class="inline-flex" aria-hidden="true">
				<ArrowNarrowUpSvg class="size-3" />
				<ArrowNarrowDownSvg class="size-3" />
			</span>
			line
		</span>
		<span class="inline-flex items-center gap-1">
			<span class="inline-flex" aria-hidden="true"><ArrowNarrowLeftSvg class="size-3" /></span>
			parent
		</span>
		<span class="inline-flex items-center gap-1">
			<span class="inline-flex" aria-hidden="true"><ArrowNarrowRightSvg class="size-3" /></span>
			enter call
		</span>
	</span>
</footer>
