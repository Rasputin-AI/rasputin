import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

let source: Promise<{ plugin: string }> | undefined;

const pluginEntry = fileURLToPath(new URL('../workspace/rasputin-plugin.ts', import.meta.url));

const isTransientBundleError = (details: string) => {
	return details.includes('Unexpected reading file') || details.includes('EISDIR');
};

const buildPlugin = async () => {
	let details = '';

	// Bun on Windows can fail the first pass under packages/~* (EISDIR / Unexpected reading file).
	for (let attempt = 0; attempt < 3; attempt++) {
		const build = await Bun.build({
			entrypoints: [pluginEntry],
			target: 'bun',
			format: 'esm',
			throw: false,
		});

		if (build.success) {
			const plugin = build.outputs.find(
				(output) => basename(output.path).replace(/\.js$/i, '') === 'rasputin-plugin',
			);
			if (plugin) return { plugin: await plugin.text() };
			details = 'Bundle did not emit the workspace plugin';
			break;
		}

		details = build.logs.map(String).filter(Boolean).join('\n');
		if (!isTransientBundleError(details)) break;
	}

	throw new Error(
		details
			? `Failed to build OpenCode workspace: ${details}`
			: 'Failed to build OpenCode workspace',
	);
};

const workspace = () => {
	source ??= buildPlugin().catch((error: unknown) => {
		source = undefined;
		throw error;
	});
	return source;
};

export const buildCompletionPlugin = async () => (await workspace()).plugin;
