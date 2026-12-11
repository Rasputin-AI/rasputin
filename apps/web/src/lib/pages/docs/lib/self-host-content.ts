export const vercelAiGatewayKeysUrl =
	'https://vercel.com/docs/ai-gateway/authentication-and-byok#api-keys';
export const typesafeAiQuickstartUrl = 'https://docs.typesafe.ai/introduction/quickstart';
export const caddyHttpsSetupUrl = 'https://caddyserver.com/docs/automatic-https';
export const nginxProxySetupUrl = 'https://nginx.org/en/docs/http/ngx_http_proxy_module.html';
export const githubAppRegistrationUrl =
	'https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app';

export const selfHostCloneCommands = [
	'# Get the code',
	'git clone --branch self-hosted/v0.1.2 https://github.com/Rasputin-AI/rasputin rasputin',
	'cd rasputin',
	'',
	'# Create a private configuration file',
	'cp .env.self-hosted.example .env.self-hosted',
	'chmod 600 .env.self-hosted',
].join('\n');

export const selfHostPublicUrls = [
	'WEB_ORIGIN=https://app.example.com',
	'API_ORIGIN=https://api.app.example.com',
	'AWS_PUBLIC_ENDPOINT_URL_S3=https://assets.app.example.com',
].join('\n');

export const selfHostCaddyfile = [
	'app.example.com {',
	'    reverse_proxy 127.0.0.1:5173',
	'}',
	'',
	'api.app.example.com {',
	'    reverse_proxy 127.0.0.1:3000',
	'}',
	'',
	'assets.app.example.com {',
	'    reverse_proxy 127.0.0.1:9000',
	'}',
].join('\n');

export const selfHostNginxConfig = [
	'# Add this file to the http context.',
	'map $host $rasputin_port {',
	'    default                   5173;',
	'    api.app.example.com       3000;',
	'    assets.app.example.com    9000;',
	'}',
	'',
	'server {',
	'    listen 80;',
	'    server_name app.example.com api.app.example.com assets.app.example.com;',
	'    return 301 https://$host$request_uri;',
	'}',
	'',
	'server {',
	'    listen 443 ssl;',
	'    server_name app.example.com api.app.example.com assets.app.example.com;',
	'',
	'    # Use a certificate that covers all three names.',
	'    ssl_certificate     /path/to/fullchain.pem;',
	'    ssl_certificate_key /path/to/privkey.pem;',
	'    client_max_body_size 128m;',
	'',
	'    location / {',
	'        proxy_pass http://127.0.0.1:$rasputin_port;',
	'        proxy_http_version 1.1;',
	'        proxy_set_header Host $host;',
	'        proxy_set_header X-Forwarded-Proto $scheme;',
	'        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;',
	'        proxy_buffering off;',
	'    }',
	'}',
].join('\n');

export const selfHostComposeUp = [
	'# Use the self-hosted Compose file and its settings',
	'compose() {',
	'  docker compose --env-file .env.self-hosted -f docker-compose.self-hosted.yml "$@"',
	'}',
	'',
	'# Build Rasputin, run migrations, and start the services',
	'compose up -d --build --wait',
].join('\n');

export const selfHostHealthChecks = [
	'# List running containers and completed setup jobs',
	'compose ps -a',
	'',
	'# Check that both hosts respond through your HTTPS proxy',
	"curl -fsS -o /dev/null -w 'Dashboard HTTP %{http_code}\\n' https://app.example.com/status",
	"curl -fsS -o /dev/null -w 'API HTTP %{http_code}\\n' https://api.app.example.com/status",
].join('\n');

export const selfHostCreateOwner = [
	'# Replace the email address with yours',
	'export RASPUTIN_OWNER_EMAIL=you@example.com',
	'',
	'# Enter a password at the prompt. Your typing is hidden.',
	'(',
	'  read -rsp "Owner password: " RASPUTIN_OWNER_PASSWORD || exit 1',
	"  printf '\\n'",
	'  export RASPUTIN_OWNER_PASSWORD',
	'  compose run --rm -e RASPUTIN_OWNER_EMAIL -e RASPUTIN_OWNER_PASSWORD owner',
	')',
].join('\n');

export const selfHostUpgradeCommands = [
	'# Replace this with the self-hosted release tag you want to install',
	'target_tag=self-hosted/vX.Y.Z',
	'',
	'(',
	'  set -e',
	'  git fetch --tags origin',
	'  git switch --detach "$target_tag"',
	'',
	'  # Run the new migration service before restarting the app',
	'  compose stop web api worker',
	'  compose up -d --build --force-recreate migrate',
	'  compose wait migrate',
	'  compose up -d --build --wait',
	')',
].join('\n');
