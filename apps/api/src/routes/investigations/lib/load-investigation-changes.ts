import { TABLES } from '~core/constants';
import { db } from '~db';
import { Conversations } from '~db/services';

export const loadInvestigationChanges = async ({
	investigationId,
	organizationId,
	revisionId,
}: {
	investigationId: string;
	organizationId: string;
	revisionId?: string;
}) => {
	const investigation = await db
		.selectFrom(TABLES.Investigation)
		.select('conversation_id')
		.where('id', '=', investigationId)
		.where('organization_id', '=', organizationId)
		.executeTakeFirst();
	if (!investigation) return null;

	const revision = investigation.conversation_id
		? await Conversations.loadFixRevision(investigation.conversation_id, revisionId)
		: null;

	if (revisionId && !revision) return null;
	return { patch: revision?.content.patch ?? '', revisionId: revision?.id ?? null };
};
