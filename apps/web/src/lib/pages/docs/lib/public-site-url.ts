import { WEB_ORIGIN } from '~core/origin';

export const publicSiteUrl = (path: string) => `${WEB_ORIGIN}${path}`;
