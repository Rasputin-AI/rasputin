import type { AlertContent } from '../../lib/alert-content';
import { toSlackMrkdwn } from './to-slack-mrkdwn';

type SlackAlertMessage = {
	text: string;
	blocks: SlackAlertBlock[];
};

export type SlackButtonElement = {
	type: 'button';
	text: { type: 'plain_text'; text: string };
	action_id: string;
	url?: string;
	style?: 'primary';
};

export type SlackAlertBlock =
	| { type: 'section'; text: { type: 'mrkdwn'; text: string } }
	| { type: 'actions'; elements: SlackButtonElement[] };

const SLACK_SECTION_TEXT_LIMIT = 3000;

const clipMrkdwn = (text: string): string => {
	if (text.length <= SLACK_SECTION_TEXT_LIMIT) return text;
	return `${text.slice(0, SLACK_SECTION_TEXT_LIMIT - 1)}…`;
};

export const slackSectionText = (
	blocks: SlackAlertBlock[] | undefined,
	fallback: string,
): string => {
	const section = blocks?.find((block) => block.type === 'section');
	return section?.type === 'section' ? section.text.text : fallback;
};

export const renderSlackAlert = (alert: AlertContent): SlackAlertMessage => {
	const body = toSlackMrkdwn(alert.body);
	const sectionText = clipMrkdwn(`*${alert.title}*\n\n*Project:* ${alert.projectName}\n\n${body}`);

	return {
		text: `${alert.title} — ${alert.projectName}`,
		blocks: [{ type: 'section', text: { type: 'mrkdwn', text: sectionText } }],
	};
};
