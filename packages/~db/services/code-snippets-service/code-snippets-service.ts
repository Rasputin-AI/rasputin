import { findCodeSnippetByKey, upsertCodeSnippetHit, upsertCodeSnippetMiss } from './lib';

export class CodeSnippets {
	static findByKey = findCodeSnippetByKey;
	static upsertHit = upsertCodeSnippetHit;
	static upsertMiss = upsertCodeSnippetMiss;
}
