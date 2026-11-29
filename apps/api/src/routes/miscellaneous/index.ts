import { Elysia } from 'elysia';
import { throwErrorHandler } from './throw-error.handler';

export const miscellaneousRoute = new Elysia().group('/miscellaneous', (group) =>
	group.use(throwErrorHandler),
);
