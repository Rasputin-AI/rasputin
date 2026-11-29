export const TRIAGE_LLM = {
	canonicalModel: 'gemini-2.5-flash',
	gateway: 'vercel',
	provider: 'google',
	region: 'global',
	modelId: 'google/gemini-2.5-flash',
} as const;

export const INVESTIGATION_LLM = {
	prod: {
		canonicalModel: 'gpt-6.2-sol',
		gateway: 'vercel',
		provider: 'openai',
		region: 'global',
		modelId: 'openai/gpt-6.2-sol',
	},
	dev: {
		canonicalModel: 'gpt-6-luna',
		gateway: 'vercel',
		provider: 'openai',
		region: 'global',
		modelId: 'openai/gpt-6-luna',
	},
} as const;

export const JEV_LLM = {
	canonicalModel: 'jev',
	gateway: 'typesafe',
	provider: 'typesafe',
	region: 'global',
	modelId: 'jev-latest',
} as const;

export const EMBEDDING_LLM = {
	canonicalModel: 'text-embedding-3-small',
	gateway: 'vercel',
	provider: 'azure',
	region: 'global',
	modelId: 'azure/text-embedding-3-small', // azure openai model id since azure has ZDR
	dimensions: 1536,
} as const;
