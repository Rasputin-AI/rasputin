import { abort } from './lib/abort';
import { addRemoteMcp } from './lib/add-remote-mcp';
import { buildCompletionPlugin } from './lib/build-completion-plugin';
import { cleanupResolvedWorkspaces } from './lib/cleanup-resolved-workspaces';
import { createClient } from './lib/create-client';
import { createSession } from './lib/create-session';
import { deleteWorkspace } from './lib/delete-workspace';
import { events } from './lib/events';
import { getCompletionToken, verifyCompletionToken } from './lib/get-completion-token';
import { getMessage } from './lib/get-message';
import { getMessages } from './lib/get-messages';
import { getConversationPromptId, getPromptId } from './lib/get-prompt-id';
import { getServerPassword } from './lib/get-server-password';
import { getStatuses } from './lib/get-statuses';
import { getTurn } from './lib/get-turn';
import { health } from './lib/health';
import { persistTurn } from './lib/persist-turn';
import { projectEvent } from './lib/project-event';
import { projectTurn } from './lib/project-turn';
import { prompt } from './lib/prompt';
import { startTurn } from './lib/start-turn';

export type { ConversationWorkspace, OpenCodeEvent, OpenCodeMessage } from './lib/types';

export class OpenCodeClient {
	constructor(
		readonly serverUrl: string,
		readonly password: string,
		readonly directory = '/repo',
	) {}

	static create = createClient;
	static getServerPassword = getServerPassword;
	static getCompletionToken = getCompletionToken;
	static verifyCompletionToken = verifyCompletionToken;
	static buildCompletionPlugin = buildCompletionPlugin;
	static getPromptId = getPromptId;
	static getConversationPromptId = getConversationPromptId;
	static getTurn = getTurn;
	static projectEvent = projectEvent;
	static projectTurn = projectTurn;
	static startTurn = startTurn;
	static persistTurn = persistTurn;
	static deleteWorkspace = deleteWorkspace;
	static cleanupResolvedWorkspaces = cleanupResolvedWorkspaces;

	health = health;
	addRemoteMcp = addRemoteMcp;
	createSession = createSession;
	getMessages = getMessages;
	getMessage = getMessage;
	getStatuses = getStatuses;
	events = events;
	prompt = prompt;
	abort = abort;
}
