import { Elysia } from 'elysia';
import { auth } from '@/auth';

const servePublicMetadata = ({ request }: { request: Request }) => auth.handler(request);

export const oauthWellKnownRoute = new Elysia({ name: 'oauth-well-known' })
	.get('/.well-known/oauth-authorization-server/api/auth', servePublicMetadata)
	.get('/.well-known/oauth-protected-resource', servePublicMetadata)
	.get('/.well-known/oauth-protected-resource/mcp', servePublicMetadata);
