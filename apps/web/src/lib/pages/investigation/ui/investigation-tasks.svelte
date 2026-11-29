<script lang="ts">
	import { fade } from 'svelte/transition';
	import type { ConversationPart, ConversationTodo } from '~db/schemas';
	import { CheckSvg, LoadingSpinnerSvg, XSvg } from '~ui/lib/assets';
	import { prefersReducedMotion } from '../lib/investigation-motion';

	interface Props {
		part: Extract<ConversationPart, { type: 'todos' }>;
	}

	let { part }: Props = $props();

	const tasks = $derived(part.items);
	const completed = $derived(tasks.filter((task) => task.status === 'completed').length);

	const statusLabels: Record<ConversationTodo['status'], string> = {
		pending: 'Pending',
		in_progress: 'In progress',
		completed: 'Completed',
		cancelled: 'Cancelled',
	};

	const textClasses: Record<ConversationTodo['status'], string> = {
		pending: 'text-foreground-lighter',
		in_progress: 'font-medium text-foreground-default',
		completed: 'text-foreground-light',
		cancelled: 'text-foreground-lighter line-through',
	};
</script>

{#if tasks.length}
	<section aria-label="Todo list">
		<div class="mb-4 flex items-center gap-3">
			<span class="text-sm font-medium text-foreground-light">Todo list</span>
			<span class="text-xs text-foreground-lighter">{completed}/{tasks.length} complete</span>
		</div>
		<ol>
			{#each tasks as task, index (index)}
				<li
					class="relative flex items-start gap-4 pb-6 last:pb-0"
					aria-current={task.status === 'in_progress' ? 'step' : undefined}
				>
					{#if index < tasks.length - 1}
						<span class="absolute bottom-0 left-3 top-6 w-px bg-border-default" aria-hidden="true"></span>
					{/if}

					<span
						role="img"
						aria-label={statusLabels[task.status]}
						class={[
							'relative flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 motion-reduce:transition-none',
							task.status === 'completed'
								? 'border-pill-success-border bg-pill-success-bg text-pill-success-fg'
								: task.status === 'in_progress'
									? 'border-border-stronger text-foreground-default'
									: 'border-border-default text-foreground-lighter',
						]}
					>
						{#if task.status === 'completed'}
							<span in:fade={{ duration: prefersReducedMotion() ? 0 : 150 }}><CheckSvg class="size-3.5" /></span>
						{:else if task.status === 'in_progress'}
							<LoadingSpinnerSvg class="size-3.5" />
						{:else if task.status === 'cancelled'}
							<XSvg class="size-3.5" />
						{:else}
							<span class="text-[11px] tabular-nums" aria-hidden="true">
								{index + 1}
							</span>
						{/if}
					</span>

					<div class="min-w-0 pt-0.5">
						<p class={['wrap-break-word text-sm leading-5 transition-colors duration-200 motion-reduce:transition-none', textClasses[task.status]]}>
							{task.content}
						</p>
					</div>
				</li>
			{/each}
		</ol>
		{#if part.details.error}
			<p class="mt-3 text-xs text-error" role="alert">{part.details.error}</p>
		{/if}
	</section>
{:else if part.details.error}
	<p class="text-xs text-error" role="alert">{part.details.error}</p>
{/if}
