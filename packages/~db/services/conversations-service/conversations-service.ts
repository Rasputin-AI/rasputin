import {
	acknowledgeConversationPrompt,
	beginConversationTurn,
	completeConversationTurn,
	createConversation,
	loadConversationFixRevision,
	loadConversationHistory,
	loadConversationRevisions,
	loadConversationTurn,
	recordConversationTurnUsage,
	saveConversationArtifacts,
	saveConversationRevisions,
	updateInvestigationFromTurn,
} from './lib';

export class Conversations {
	static acknowledgePrompt = acknowledgeConversationPrompt;
	static loadTurn = loadConversationTurn;
	static saveRevisions = saveConversationRevisions;
	static saveArtifacts = saveConversationArtifacts;
	static recordUsage = recordConversationTurnUsage;
	static updateInvestigation = updateInvestigationFromTurn;
	static loadHistory = loadConversationHistory;
	static loadFixRevision = loadConversationFixRevision;
	static loadRevisions = loadConversationRevisions;
	static create = createConversation;
	static completeTurn = completeConversationTurn;
	static beginTurn = beginConversationTurn;
}
