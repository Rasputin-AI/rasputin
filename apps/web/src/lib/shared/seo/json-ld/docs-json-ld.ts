import type { PageHead } from '~core/constants';
import { canonicalPageUrl } from '../canonical-page-url';
import { jsonLdIds } from './json-ld-ids';

const pageNode = (
	type: 'CollectionPage' | 'TechArticle',
	origin: string,
	pathname: string,
	head: PageHead,
): object => {
	const ids = jsonLdIds(origin);
	const url = canonicalPageUrl(origin, pathname);

	return {
		'@type': type,
		'@id': url,
		url,
		name: head.title,
		...(type === 'TechArticle' ? { headline: head.title } : {}),
		description: head.description,
		isPartOf: { '@id': ids.website },
		about: { '@id': ids.software },
		publisher: { '@id': ids.organization },
	};
};

export const buildDocsIndexJsonLd = (
	origin: string,
	pathname: string,
	head: PageHead,
): object[] => [pageNode('CollectionPage', origin, pathname, head)];

export const buildTechArticleJsonLd = (
	origin: string,
	pathname: string,
	head: PageHead,
): object[] => [pageNode('TechArticle', origin, pathname, head)];
