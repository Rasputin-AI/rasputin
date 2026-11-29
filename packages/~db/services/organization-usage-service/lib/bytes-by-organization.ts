export const bytesByOrganization = (
	rows: { organization_id: string; row_bytes: number }[],
): { organizationId: string; bytes: number }[] => {
	const totals = new Map<string, number>();

	for (const row of rows) {
		totals.set(row.organization_id, (totals.get(row.organization_id) ?? 0) + Number(row.row_bytes));
	}

	return [...totals.entries()].map(([organizationId, bytes]) => ({ organizationId, bytes }));
};
