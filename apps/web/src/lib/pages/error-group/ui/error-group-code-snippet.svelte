<script lang="ts">
	import { CodeSnippet } from '$lib/shared/code-snippet';
	import type { ErrorGroupStackSnippet } from '~core/data-types';

	interface Props {
		snippet: ErrorGroupStackSnippet | null;
		loading: boolean;
	}

	let { snippet, loading }: Props = $props();
</script>

<CodeSnippet {snippet} {loading} tone="error" targetLabel="Throw site" />
