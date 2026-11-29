import { Slack } from '~integrations/server';

type VerifiedSlackBody = { ok: true; rawBody: string } | { ok: false };

export const readVerifiedSlackBody = async (request: Request): Promise<VerifiedSlackBody> => {
	const rawBody = await request.text();
	const verified = Slack.verifyRequestSignature(
		rawBody,
		request.headers.get('X-Slack-Signature'),
		request.headers.get('X-Slack-Request-Timestamp'),
	);

	if (!verified) return { ok: false };
	return { ok: true, rawBody };
};
