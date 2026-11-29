import { Elysia } from 'elysia';
import { logger } from '~core/logger';
import { SlackInstallations } from '~db/services';
import { parseSlackEvent } from './lib/parse-slack-event';
import { readVerifiedSlackBody } from './lib/read-verified-slack-body';

export const postSlackEventsHandler = new Elysia().post('/events', async ({ request, set }) => {
	const verified = await readVerifiedSlackBody(request);
	if (!verified.ok) {
		set.status = 401;
		return 'invalid request signature';
	}

	const event = parseSlackEvent(verified.rawBody);
	if (!event) {
		set.status = 400;
		return 'invalid payload';
	}

	if (event.kind === 'url_verification') {
		return new Response(JSON.stringify({ challenge: event.challenge }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	if (event.kind === 'uninstall') {
		await SlackInstallations.deleteByTeamId(event.teamId, logger.createContext());
	}

	return new Response(null, { status: 200 });
});
