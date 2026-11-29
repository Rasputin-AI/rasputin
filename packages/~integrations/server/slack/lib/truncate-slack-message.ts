const MAX_SLACK_MESSAGE_LENGTH = 4_000;

export const truncateSlackMessage = (
	message: string,
	maxLength = MAX_SLACK_MESSAGE_LENGTH,
): string => {
	if (message.length <= maxLength) return message;
	return `${message.slice(0, maxLength - 1)}…`;
};
