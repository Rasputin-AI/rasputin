import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { configDotenv } from 'dotenv';
import { TABLES } from '~core/constants';
import { db } from '~db/client';
import { Conversations } from '~db/services';

configDotenv({ path: '.env' });

const investigationId = process.argv[2]?.trim();
if (!investigationId) {
	console.error('Usage: bun run fetch:opencode-session <investigationId>');
	process.exit(1);
}

const investigation = await db
	.selectFrom(TABLES.Investigation)
	.select('conversation_id')
	.where('id', '=', investigationId)
	.executeTakeFirstOrThrow();

if (!investigation.conversation_id) {
	console.error('Investigation has no conversation.');
	process.exit(1);
}

const messages: unknown[] = [];
let before: string | undefined;

do {
	const history = await Conversations.loadHistory(investigation.conversation_id, before);
	messages.unshift(...history.messages);
	before = history.before ?? undefined;
} while (before);

const revisions = await db
	.selectFrom(TABLES.ConversationRevision)
	.selectAll()
	.where('conversation_id', '=', investigation.conversation_id)
	.orderBy('position', 'asc')
	.execute();

const outputDir = join(import.meta.dir, '.rasputin', investigationId);

await mkdir(outputDir, { recursive: true });

const output = {
	conversation_id: investigation.conversation_id,
	messages,
	revisions,
};

const outputPath = join(outputDir, 'conversation.json');
await writeFile(outputPath, JSON.stringify(output, null, 2));

await db.destroy();
console.info(`Wrote ${outputPath}`);
