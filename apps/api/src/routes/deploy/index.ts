import { Elysia } from 'elysia';
import { postDeployHandler } from './post-deploy.handler';

export const deployRoute = new Elysia().group('/deploy', (app) => app.use(postDeployHandler));
