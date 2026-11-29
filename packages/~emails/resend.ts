import { render } from '@react-email/render';
import { createElement } from 'react';
import { Resend as ResendClient } from 'resend';
import env from '~env';
import type { EmailTemplateProps, RegisteredEmailTemplate } from './lib/email-template-definitions';
import { loadEmailComponent } from './lib/load-email-component';

type SendEmailOptions = {
	from?: string;
	replyTo?: string;
};

class Resend {
	private static instance: Resend | undefined;

	private constructor(private readonly client: ResendClient) {}

	static async init(): Promise<Resend | undefined> {
		if (Resend.instance) return Resend.instance;
		if (!env.features.email) return undefined;

		const apiKey = env.resend.API_KEY;

		if (!apiKey) {
			throw new Error('RESEND_API_KEY is not set');
		}

		if (!env.resend.FROM) {
			throw new Error('RESEND_FROM is not set');
		}

		Resend.instance = new Resend(new ResendClient(apiKey));
		return Resend.instance;
	}

	async sendEmail<T extends RegisteredEmailTemplate>(
		to: string,
		template: T,
		props: EmailTemplateProps<T>,
		options?: SendEmailOptions,
	) {
		const component = await loadEmailComponent(template.key);
		const html = await render(createElement(component, props));
		const from = options?.from ?? env.resend.FROM;

		if (!from) {
			throw new Error('RESEND_FROM is not set');
		}

		const { data, error } = await this.client.emails.send({
			from,
			to,
			subject: template.subject,
			html,
			replyTo: options?.replyTo,
		});

		if (error) {
			throw new Error(error.message);
		}

		return data;
	}
}

export const resend = {
	async sendEmail<T extends RegisteredEmailTemplate>(
		to: string,
		template: T,
		props: EmailTemplateProps<T>,
		options?: SendEmailOptions,
	) {
		const client = await Resend.init();
		if (!client) throw new Error('Email is not configured');
		return client.sendEmail(to, template, props, options);
	},
};

await Resend.init();
