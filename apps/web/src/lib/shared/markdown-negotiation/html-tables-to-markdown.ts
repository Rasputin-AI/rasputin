const PLACEHOLDER = (index: number) => `MDTABLEPLACEHOLDER${index}`;

const decodeEntities = (value: string): string =>
	value
		.replaceAll('&amp;', '&')
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&quot;', '"')
		.replaceAll('&#39;', "'")
		.replaceAll('&nbsp;', ' ');

const stripTags = (value: string): string => value.replace(/<[^>]+>/g, '');

const cellToMarkdown = (inner: string): string => {
	let value = inner.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_match, text: string) => {
		return `\`${stripTags(text)}\``;
	});

	value = value.replace(
		/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,
		(_match, href: string, text: string) => `[${stripTags(text).trim()}](${href})`,
	);

	return decodeEntities(stripTags(value)).replace(/\s+/g, ' ').trim().replaceAll('|', '\\|');
};

const tableToMarkdown = (tableHtml: string): string => {
	const rows = [...tableHtml.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)].map((row) =>
		[...row[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) =>
			cellToMarkdown(cell[1] ?? ''),
		),
	);
	const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
	if (width === 0) return '';

	const padded = rows.map((row) => Array.from({ length: width }, (_, index) => row[index] ?? ''));
	const header = padded[0];
	if (!header) return '';

	return [
		`| ${header.join(' | ')} |`,
		`| ${header.map(() => '---').join(' | ')} |`,
		...padded.slice(1).map((row) => `| ${row.join(' | ')} |`),
	].join('\n');
};

// accept-md does not support tables, so we need to convert them to markdown ourselves
export const convertHtmlTablesForMarkdown = (
	html: string,
): { html: string; restore: (markdown: string) => string } => {
	const tables: string[] = [];

	const withPlaceholders = html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (tableHtml) => {
		const markdown = tableToMarkdown(tableHtml);
		if (!markdown) return tableHtml;

		const index = tables.length;
		tables.push(markdown);
		return `<p>${PLACEHOLDER(index)}</p>`;
	});

	return {
		html: withPlaceholders,
		restore: (markdown) =>
			tables.reduce(
				(result, table, index) => result.replace(PLACEHOLDER(index), () => `\n${table}\n`),
				markdown,
			),
	};
};
