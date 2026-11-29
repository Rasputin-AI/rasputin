export type PolicyDate = {
	iso: string;
	label: string;
};

export type PolicySpan = string | { type: 'email' } | { type: 'link'; href: string; label: string };

export type PolicyBlock =
	| { type: 'h3'; id: string; label: string }
	| { type: 'p'; spans: PolicySpan[] }
	| { type: 'ul'; items: PolicySpan[][] };

export type PolicySection = {
	id: string;
	label: string;
	blocks: PolicyBlock[];
};

export const policyParagraph = (...spans: PolicySpan[]): PolicyBlock => ({
	type: 'p',
	spans,
});

export const policyList = (...items: PolicySpan[][]): PolicyBlock => ({
	type: 'ul',
	items,
});

export const policyHeading = (id: string, label: string): PolicyBlock => ({
	type: 'h3',
	id,
	label,
});

export const policyLink = (href: string, label: string): PolicySpan => ({
	type: 'link',
	href,
	label,
});
