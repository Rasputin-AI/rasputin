<script lang="ts" generics="T">
	type Column<T> = {
		header: string;
		class?: string;
		headerClass?: string;
		align?: 'left' | 'right' | 'center';
		accessor: (row: T) => string | number | null | undefined;
	};

	interface Props {
		columns: Column<T>[];
		rows: T[];
		getRowKey: (row: T) => string;
		class?: string;
		emptyMessage?: string;
	}

	let {
		columns,
		rows,
		getRowKey,
		class: className = '',
		emptyMessage = 'No results',
	}: Props = $props();

	const alignClass = (align: Column<T>['align'] | undefined) => {
		switch (align) {
			case 'right':
				return 'text-right';
			case 'center':
				return 'text-center';
			default:
				return 'text-left';
		}
	};
</script>

<div
	class="overflow-hidden rounded-md border border-border-default bg-background-surface-100 {className}"
>
	<table class="w-full border-collapse text-sm">
		<thead>
			<tr class="border-b border-border-default bg-background-alternative">
				{#each columns as column (column.header)}
					<th
						scope="col"
						class="px-4 py-2.5 text-xs font-medium text-foreground-light {alignClass(
							column.align
						)} {column.headerClass ?? ''}"
					>
						{column.header}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody class="bg-background-surface-100">
			{#if rows.length === 0}
				<tr>
					<td colspan={columns.length} class="px-4 py-8 text-center text-sm text-foreground-light">
						{emptyMessage}
					</td>
				</tr>
			{:else}
				{#each rows as row (getRowKey(row))}
					<tr
						class="border-b border-border-muted transition-colors last:border-b-0 hover:bg-background-overlay-hover"
					>
						{#each columns as column (column.header)}
							<td
								class="px-4 py-3 text-foreground-default {alignClass(column.align)} {column.class ??
									''}"
							>
								{column.accessor(row) ?? '—'}
							</td>
						{/each}
					</tr>
				{/each}
			{/if}
		</tbody>
	</table>
</div>
