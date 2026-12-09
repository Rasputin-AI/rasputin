<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { ErrorGroupListItemSchema } from '~core/data-types/error-group-list-item';
	import { errorGroupHeadline } from '~core/lib/error-group-headline';
	import ErrorGroupOccurrenceBadges from '../../error-group/ui/error-group-occurrence-badges.svelte';

	interface Props {
		error: ErrorGroupListItemSchema;
		selected: boolean;
	}

	let { error, selected }: Props = $props();

	const headline = $derived(errorGroupHeadline(error.headline, error.message));
</script>

<a
	href={ROUTES.web.dashboard.projectErrorGroup(error.project_id, error.id)}
	aria-current={selected ? 'page' : undefined}
	data-sveltekit-noscroll
	class={[
		'block px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-link',
		selected
			? 'bg-background-overlay-hover shadow-[inset_2px_0_0_var(--color-brand-link)]'
			: 'hover:bg-background-alternative',
	]}
>
	<span class="line-clamp-2 wrap-anywhere text-sm font-medium text-foreground-default" title={headline}>
		{headline}
	</span>
	<span class="mt-2 flex flex-wrap items-center gap-1.5">
		<ErrorGroupOccurrenceBadges lastSeenAt={error.last_seen_at} occurrenceCount={error.occurrence_count} />
	</span>
</a>
