import { Elysia } from 'elysia';

// Public dogfood endpoint: hit this to confirm the Rasputin Elysia SDK captures uncaught handler errors.
export const throwErrorHandler = new Elysia().get('/throw', () => {
	throw new Error('Intentional SDK dogfood error');
});
