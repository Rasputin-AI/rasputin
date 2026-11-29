import type { OpenCodeClient } from '../opencode-client';

export type OpenCodeMessage = {
	info: {
		id: string;
		role: 'user' | 'assistant';
		time: { created: number; completed?: number };
		error?: { name: string; data?: { message?: string } };
		[key: string]: unknown;
	};
	parts: Record<string, unknown>[];
};

export type OpenCodeEvent = { type: string; properties: Record<string, unknown> };

export type ConversationWorkspace = {
	conversationId: string;
	replyId?: string;
	machineId: string;
	sessionId: string;
	client: OpenCodeClient;
	baseSha: string;
	contextId: string;
	claimGeneration?: number;
};
