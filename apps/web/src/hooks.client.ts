import posthog from 'posthog-js';
import { runtimePublicFeatures } from '~core/origin/runtime-origins';

const productionBrowser = globalThis.location?.hostname === 'rasputinai.dev';

if (runtimePublicFeatures.posthog && productionBrowser) {
	posthog.init('phc_ChFbhLb2VEsM35ATo9fPZ2PTpoAVDdKivrMtsnQ8yuST', {
		api_host: 'https://eu.i.posthog.com',
		defaults: '2026-05-30',
		capture_exceptions: false,
	});
}
