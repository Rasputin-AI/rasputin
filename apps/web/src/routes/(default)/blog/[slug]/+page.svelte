<script lang="ts">
	import { BlogPostPage } from '$lib/pages';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<BlogPostPage post={data.post} />
