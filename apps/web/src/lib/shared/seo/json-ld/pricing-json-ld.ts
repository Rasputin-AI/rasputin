import { BILLING_PLANS, type PageHead } from '~core/constants';
import { jsonLdIds } from './json-ld-ids';

export const buildPricingJsonLd = (origin: string, head: PageHead): object[] => {
	const ids = jsonLdIds(origin);
	const url = ids.pricing;

	return [
		{
			'@type': 'WebPage',
			'@id': url,
			url,
			name: head.title,
			description: head.description,
			isPartOf: { '@id': ids.website },
			about: { '@id': ids.software },
			offers: BILLING_PLANS.map((plan) => ({
				'@type': 'Offer',
				name: plan.displayName,
				price: String(plan.monthlyPriceUsd),
				priceCurrency: 'USD',
				url,
			})),
		},
	];
};
