/** Server uploads lockstep with SDK `core/src/instrumentation-manifest/instrumentation-manifest-types.ts`. */

import type { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION } from '../constants/instrumentation-manifest-schema-version';

export type InstrumentationParamBinding =
	| { kind: 'identifier'; name: string }
	| {
			kind: 'object';
			properties: Array<{ key: string; binding: InstrumentationParamBinding }>;
	  }
	| { kind: 'array'; elements: Array<InstrumentationParamBinding | { kind: 'omitted' }> }
	| { kind: 'rest'; binding: InstrumentationParamBinding }
	| { kind: 'omitted' };

export type InstrumentationManifestSourceFile = {
	packageName?: string;
	packageRelativePath: string;
	repositoryPath?: string;
};

export type InstrumentationManifestContent = {
	schema_version: typeof INSTRUMENTATION_MANIFEST_SCHEMA_VERSION;
	sourceRoots?: {
		default?: string;
		packages: Record<string, string>;
	};
	verification?: SourceVerification;
	sources: InstrumentationManifestSourceFile[];
};

export type SourceVerification = {
	status: 'verified' | 'partial' | 'ambiguous' | 'unavailable' | 'commit_not_found';
	verified: number;
	unresolved: Array<{
		packageName?: string;
		packageRelativePath: string;
		reason:
			| 'not_found'
			| 'ambiguous'
			| 'invalid_mapping'
			| 'github_unavailable'
			| 'commit_not_found';
		candidates?: string[];
	}>;
	packages?: Array<{
		packageName?: string;
		repositoryRoot: string;
	}>;
};
