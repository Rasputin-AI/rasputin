import { truncateSlackMessage } from './truncate-slack-message';

const MAX_SLACK_MESSAGE_LENGTH = 4_000;

const stringifyForSlack = (value: unknown): string => {
	try {
		return (
			JSON.stringify(
				value,
				(_, item: unknown) => {
					if (!(item instanceof Error)) return item;
					return { name: item.name, message: item.message, stack: item.stack };
				},
				2,
			) ?? String(value)
		);
	} catch {
		return String(value);
	}
};

export const formatSlackAlert = (title: string, details: unknown): string => {
	const maxLength = MAX_SLACK_MESSAGE_LENGTH;
	const codeBlockStart = `${title}\n\`\`\`\n`;
	const codeBlockEnd = '\n```';
	const maxDetailsLength = maxLength - codeBlockStart.length - codeBlockEnd.length;

	return `${codeBlockStart}${truncateSlackMessage(stringifyForSlack(details), maxDetailsLength)}${codeBlockEnd}`;
};
