<script lang="ts">
	import { BlogIndexPage } from '$lib/pages';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<BlogIndexPage posts={data.posts} />
