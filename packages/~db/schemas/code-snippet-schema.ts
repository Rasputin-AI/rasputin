import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const codeSnippetSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	release: z.string().min(1),
	path: z.string().min(1),
	target_line: z.number().int().positive(),
	start_line: z.number().int().positive(),
	end_line: z.number().int().positive(),
	content: z.string().nullable(),
	fetched_at: dateSchema,
	expires_at: dateSchema,
	created_at: dateSchema,
});

export type CodeSnippetSchema = z.infer<typeof codeSnippetSchema>;
