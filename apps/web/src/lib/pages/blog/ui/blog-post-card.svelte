<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { BlogPostMeta } from '../lib/parse-blog-post';

	interface Props {
		post: BlogPostMeta;
	}

	let { post }: Props = $props();
</script>

<li class="m-0 border-t border-border-default first:border-t-0">
	<a
		href={ROUTES.web.blogPost(post.slug)}
		class="group grid grid-cols-[8rem_minmax(0,1fr)] gap-x-10 py-6 sm:grid-cols-1 sm:gap-y-3 sm:py-5"
	>
		<div>
			<time class="text-sm text-foreground-lighter" datetime={post.publishedAt}>
				{post.publishedOn}
			</time>
			<p class="mt-2">
				<span
					class="inline-block rounded-sm border border-border-default bg-background-surface-100 px-1.5 py-0.5 text-xs text-foreground-light"
				>
					{post.category}
				</span>
			</p>
		</div>
		<div>
			<h2
				class="text-xl font-medium tracking-tight text-foreground-default transition-colors group-hover:text-brand-link sm:text-lg"
			>
				{post.title}
			</h2>
			<p class="mt-1.5 text-[15px] leading-relaxed text-foreground-light">
				{post.description}
			</p>
			<p class="mt-2 text-sm text-foreground-lighter">{post.author}</p>
		</div>
	</a>
</li>
