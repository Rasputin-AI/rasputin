export type InvestigationReportSection = {
	title: string;
	text: string;
};

const investigationTextChunks = (text: string) => text.match(/\S+\s*/g) ?? [];

export const visibleInvestigationText = (text: string, chunks: number) => {
	return investigationTextChunks(text).slice(0, Math.max(0, chunks)).join('');
};

export const investigationReportChunkCount = (sections: InvestigationReportSection[]) => {
	return sections.reduce(
		(count, section) => count + investigationTextChunks(section.text).length,
		0,
	);
};

export const visibleInvestigationSections = (
	sections: InvestigationReportSection[],
	chunks: number,
) => {
	let remaining = chunks;
	const visible: InvestigationReportSection[] = [];

	for (const section of sections) {
		if (!section.text) continue;
		if (remaining <= 0) break;

		const count = investigationTextChunks(section.text).length;
		const take = Math.min(count, remaining);
		visible.push({ title: section.title, text: visibleInvestigationText(section.text, take) });
		remaining -= take;
	}

	return visible;
};
