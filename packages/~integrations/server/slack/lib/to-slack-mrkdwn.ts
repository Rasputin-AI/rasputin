export const toSlackMrkdwn = (discordMarkdown: string): string => {
	return discordMarkdown
		.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<$2|$1>')
		.replace(/\*\*(.+?)\*\*/g, '*$1*');
};
