// Supplied by the application; a provider's message role does not identify its author.
export type ConversationSender =
	| { type: 'user'; user_id: string }
	| { type: 'agent'; agent_key: string }
	| { type: 'system' };
