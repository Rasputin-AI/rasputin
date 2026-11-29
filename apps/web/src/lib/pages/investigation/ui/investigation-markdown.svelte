<script lang="ts">
	import { renderInvestigationMarkdown } from '../lib/render-investigation-markdown';
	import '$lib/shared/syntax-highlight.css';

	interface Props {
		text: string;
		size?: 'sm' | 'xs';
	}

	let { text, size = 'sm' }: Props = $props();

	const html = $derived(renderInvestigationMarkdown(text));
</script>

{#if html}
	<div
		class={[
			'syntax-highlight flex flex-col overflow-x-auto wrap-break-word text-foreground-light',
			size === 'xs'
				? 'gap-2 text-xs [&_code]:text-[0.6875rem]'
				: 'gap-3 text-sm [&_code]:text-[0.8125rem]',
			'[&_p]:m-0 [&_p]:leading-relaxed [&_ul]:m-0 [&_ul]:list-outside [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:leading-relaxed',
			'[&_ol]:m-0 [&_ol]:list-outside [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:leading-relaxed [&_li+li]:mt-1',
			'[&_strong]:font-medium [&_strong]:text-foreground-default [&_em]:italic',
			'[&_a]:text-brand-link [&_a]:underline [&_a]:underline-offset-2',
			'[&_code]:rounded-sm [&_code]:bg-background-surface-200 [&_code]:px-[0.35em] [&_code]:py-[0.1em] [&_code]:font-mono [&_code]:text-foreground-default',
			'[&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border-default [&_pre]:bg-background-alternative [&_pre]:px-4 [&_pre]:py-3',
			'[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-xs [&_pre_code]:leading-[1.6] [&_pre_code]:text-(--syntax-fg)',
			'[&_blockquote]:m-0 [&_blockquote]:border-l-2 [&_blockquote]:border-border-default [&_blockquote]:pl-3 [&_blockquote]:text-foreground-lighter',
			'[&_table]:w-full [&_table]:border-collapse [&_table]:text-left',
			'[&_th]:border [&_th]:border-border-default [&_th]:bg-background-alternative [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-medium [&_th]:text-foreground-default',
			'[&_td]:border [&_td]:border-border-default [&_td]:px-2 [&_td]:py-1.5 [&_td]:align-top',
		]}
	>
		<!-- Raw HTML and unsafe URLs are stripped in renderInvestigationMarkdown. -->
		{@html html}
	</div>
{/if}
