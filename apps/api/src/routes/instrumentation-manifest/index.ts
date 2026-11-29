import { Elysia } from 'elysia';
import { postInstrumentationManifestHandler } from './post-instrumentation-manifest.handler';
import { postInstrumentationManifestPreflightHandler } from './post-instrumentation-manifest-preflight.handler';

export const instrumentationManifestRoute = new Elysia().group('/instrumentationManifest', (app) =>
	app.use(postInstrumentationManifestPreflightHandler).use(postInstrumentationManifestHandler),
);
