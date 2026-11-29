import type { InstrumentationManifestContent } from '~core/data-types';
import { instrumentationManifestSourceKey } from '~core/lib/instrumentation-manifest/instrumentation-manifest-source-key';

type IncomingManifestDelta = {
	addsEntries: boolean;
	hasNewSources: boolean;
};

export const instrumentationManifestFields = {
	schema_version: true,
	sourceRoots: true,
	verification: true,
	sources: true,
} satisfies Record<keyof InstrumentationManifestContent, true>;

const uniqueSourceKeys = (manifest: InstrumentationManifestContent): Set<string> =>
	new Set(manifest.sources.map(instrumentationManifestSourceKey));

const sourceRootsChanged = (
	existing: InstrumentationManifestContent['sourceRoots'],
	incoming: InstrumentationManifestContent['sourceRoots'],
): boolean => {
	if (!incoming) return false;
	const current = existing ?? { packages: {} };
	if ((incoming.default ?? undefined) !== (current.default ?? undefined)) return true;
	const incomingPackages = incoming.packages;
	const currentPackages = current.packages;
	const incomingKeys = Object.keys(incomingPackages);
	if (incomingKeys.length !== Object.keys(currentPackages).length) return true;
	return incomingKeys.some((key) => incomingPackages[key] !== currentPackages[key]);
};

export const incomingManifestDelta = (
	existing: InstrumentationManifestContent,
	incoming: InstrumentationManifestContent,
): IncomingManifestDelta => {
	if (existing.schema_version !== incoming.schema_version) {
		return { addsEntries: true, hasNewSources: true };
	}

	const existingKeys = uniqueSourceKeys(existing);
	const addedSources = incoming.sources.filter(
		(source) => !existingKeys.has(instrumentationManifestSourceKey(source)),
	);
	const remapped = sourceRootsChanged(existing.sourceRoots, incoming.sourceRoots);
	const addsEntries = remapped || addedSources.length > 0;

	return {
		addsEntries,
		hasNewSources: addsEntries,
	};
};
