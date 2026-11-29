import { type DocsPageRole, type DocsPlatform, toDocsServerPlatform } from './docs-platform';
import { deriveRasputinInitBinding } from './runtime-recorder-content';

export const securityOverviewCards: Array<{
	role: Extract<DocsPageRole, 'securityDataHandling' | 'securityRedaction' | 'securityCompliance'>;
	title: string;
	description: string;
}> = [
	{
		role: 'securityDataHandling',
		title: 'Data handling',
		description: 'TLS in transit, how your data is used, and zero-retention LLM providers.',
	},
	{
		role: 'securityRedaction',
		title: 'Redaction',
		description:
			'What we hide automatically, and how to hide more with redactKeys and ignore comments.',
	},
	{
		role: 'securityCompliance',
		title: 'Compliance',
		description: 'Privacy and subprocessors.',
	},
];

export const ignoreFileExample = `// @rasputin-ignore-file

export const readDatabaseUrl = () => process.env.DATABASE_URL;`;

export const deriveRedactionInitExample = (platform: DocsPlatform): string => {
	if (platform === 'sveltekit') {
		return `const server = node({
  // ...required options
  executionRecorder: {
    redactKeys: ['customerEmail', 'ssn'],
    excludeSources: ['src/lib/logger/**'],
  },
});`;
	}

	const init = deriveRasputinInitBinding(toDocsServerPlatform(platform));

	return `${init}
  // ...required options
  executionRecorder: {
    redactKeys: ['customerEmail', 'ssn'],
    excludeSources: ['src/logger/**'],
  },
});`;
};
