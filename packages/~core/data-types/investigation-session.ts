import type {
	ConversationMessageSchema,
	ConversationPart,
	ConversationRevisionSchema,
} from '~db/schemas';

export type InvestigationSessionStatus =
	| { type: 'idle' }
	| { type: 'busy' }
	| { type: 'retry'; attempt: number; message: string; next: number };

export type InvestigationSessionSchema = {
	conversationId: string;
	messages: ConversationMessageSchema[];
	revisions: ConversationRevisionSchema[];
	before: string | null;
	workspaceReady: boolean;
	status: InvestigationSessionStatus;
	readOnly: boolean;
	canSendMessage: boolean;
};

export type InvestigationSessionEvent =
	| { type: 'session.snapshot'; properties: InvestigationSessionSchema }
	| { type: 'message.updated'; properties: { message: ConversationMessageSchema } }
	| { type: 'message.part.updated'; properties: { messageId: string; part: ConversationPart } }
	| { type: 'message.part.removed'; properties: { messageId: string; partId: string } }
	| { type: 'message.text.delta'; properties: { messageId: string; partId: string; delta: string } }
	| { type: 'session.status'; properties: { status: InvestigationSessionStatus } }
	| { type: 'session.idle'; properties: Record<string, never> };
