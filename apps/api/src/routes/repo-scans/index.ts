import { Elysia } from 'elysia';
import { getRepoScanHandler } from './get-repo-scan.handler';

export const repoScansRoute = new Elysia().group('/repoScans', (group) =>
	group.use(getRepoScanHandler),
);
