<script lang="ts">
	interface Props {
		html: string;
	}

	let { html }: Props = $props();
</script>

<div
	class={[
		'syntax-highlight flex flex-col gap-4 text-[15px] leading-relaxed text-foreground-light',
		'[&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:scroll-mt-8 [&_h2]:text-xl [&_h2]:font-medium [&_h2]:tracking-tight [&_h2]:text-foreground-default',
		'[&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:scroll-mt-8 [&_h3]:text-lg [&_h3]:font-medium [&_h3]:text-foreground-default',
		'[&_p]:m-0 [&_ul]:m-0 [&_ul]:list-outside [&_ul]:list-disc [&_ul]:pl-5',
		'[&_ol]:m-0 [&_ol]:list-outside [&_ol]:list-decimal [&_ol]:pl-5 [&_li+li]:mt-1',
		'[&_strong]:font-medium [&_strong]:text-foreground-default [&_em]:italic',
		'[&_a]:font-medium [&_a]:text-foreground-default [&_a]:underline [&_a]:underline-offset-2',
		'[&_code]:rounded-sm [&_code]:bg-background-surface-200 [&_code]:px-[0.35em] [&_code]:py-[0.1em] [&_code]:font-mono [&_code]:text-[0.875em] [&_code]:text-foreground-default',
		'[&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border-default [&_pre]:bg-background-alternative [&_pre]:px-4 [&_pre]:py-3',
		'[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-xs [&_pre_code]:leading-[1.6] [&_pre_code]:text-(--syntax-fg)',
		'[&_blockquote]:m-0 [&_blockquote]:border-l-2 [&_blockquote]:border-border-default [&_blockquote]:pl-3 [&_blockquote]:text-foreground-lighter',
		'[&_img]:max-w-full [&_img]:rounded-md',
	]}
>
	<!-- Raw HTML and unsafe URLs are stripped in renderBlogMarkdown. -->
	{@html html}
</div>
