import { sql } from 'kysely';
import { EMBEDDING_LLM } from '~core/constants';

const toVectorLiteral = (embedding: number[]): string => {
	if (embedding.length !== EMBEDDING_LLM.dimensions) {
		throw new Error(`Embedding must have ${EMBEDDING_LLM.dimensions} dimensions`);
	}
	if (embedding.some((value) => !Number.isFinite(value))) {
		throw new Error('Embedding contains a non-finite value');
	}
	return `[${embedding.join(',')}]`;
};

export const toVectorSql = (embedding: number[]) =>
	sql<string>`${toVectorLiteral(embedding)}::vector`;
