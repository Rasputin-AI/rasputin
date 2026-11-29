import type { AlertContent } from '../../lib/alert-content';

// Discord adds its own padding around fences; blank lines around ``` become large gaps.
const tightenDiscordCodeFences = (text: string): string => {
	return text.replace(/\n[ \t]*\n+(```)/g, '\n$1').replace(/(```)[ \t]*\n+\n/g, '$1\n');
};

export const renderDiscordAlert = (alert: AlertContent): string => {
	return `**${alert.title}**\n\n**Project:** ${alert.projectName}\n\n${tightenDiscordCodeFences(alert.body)}\n\u200b`;
};
