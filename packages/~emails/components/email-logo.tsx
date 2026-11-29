import { Img } from 'react-email';
import { NEON_BUCKETS } from '~core/constants';

const logoSrc = `https://br-blue-union-a2fw1fu1.storage.c-1.eu-central-1.aws.neon.tech/${NEON_BUCKETS.PublicAssets}/emails/rasputin-logo.png`;

export function EmailLogo() {
	return <Img src={logoSrc} alt="Rasputin" width={36} height={36} style={{ display: 'block' }} />;
}
