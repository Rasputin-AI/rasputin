import { Elysia } from 'elysia';
import { getInvitationScenarioHandler } from './get-invitation-scenario.handler';
import { meHandler } from './me.handler';
import { signUpWithInvitationHandler } from './sign-up-with-invitation.handler';

export const usersRoute = new Elysia().group('/users', (group) =>
	group.use(meHandler).use(getInvitationScenarioHandler).use(signUpWithInvitationHandler),
);
