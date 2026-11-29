import type { InstrumentationManifestContent } from '~core/data-types';
import { instrumentationManifestSourceKey } from '~core/lib/instrumentation-manifest/instrumentation-manifest-source-key';

export const mergeInstrumentationManifestContent = (
	existing: InstrumentationManifestContent | null,
	incoming: InstrumentationManifestContent,
): InstrumentationManifestContent => {
	if (!existing || existing.schema_version !== incoming.schema_version) {
		return incoming;
	}

	const sources = new Map(
		existing.sources.map((source) => [instrumentationManifestSourceKey(source), source]),
	);

	for (const source of incoming.sources) {
		const key = instrumentationManifestSourceKey(source);
		const previous = sources.get(key);
		sources.set(key, {
			...previous,
			...source,
			...(source.repositoryPath || previous?.repositoryPath
				? { repositoryPath: source.repositoryPath ?? previous?.repositoryPath }
				: {}),
		});
	}

	const sourceRoots = incoming.sourceRoots ?? existing.sourceRoots;
	const verification = incoming.verification ?? existing.verification;

	return {
		schema_version: incoming.schema_version,
		...(sourceRoots ? { sourceRoots } : {}),
		...(verification ? { verification } : {}),
		sources: [...sources.values()],
	};
};
