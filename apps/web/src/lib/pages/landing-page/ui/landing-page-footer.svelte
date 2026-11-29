<script lang="ts">
	import { RASPUTIN_GITHUB_REPO_URL } from '$lib/shared/site';
	import { ROUTES } from '~core/constants';

	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();

	const footerLinks = [
		{ href: ROUTES.web.privacyPolicy, label: 'Privacy', external: false },
		{ href: ROUTES.web.termsOfService, label: 'Terms', external: false },
		{ href: RASPUTIN_GITHUB_REPO_URL, label: 'Github', external: true },
	];
</script>

<footer class={className}>
	<div
		class="mx-auto flex max-w-6xl items-center justify-between gap-6 px-8 py-6.5 sm:flex-col sm:items-start sm:px-5"
	>
		<div class="flex items-center gap-6 sm:flex-col-reverse sm:items-start sm:gap-3 w-full justify-between">
			<p class="text-sm text-foreground-lighter">© 2026 Rasputin AI. All rights reserved.</p>

			<nav aria-label="Footer" class="flex items-center gap-5">
				{#each footerLinks as link (link.href)}
					<a
						href={link.href}
						target={link.external ? '_blank' : undefined}
						rel={link.external ? 'noopener noreferrer' : undefined}
						class="text-sm text-foreground-lighter transition-colors hover:text-foreground-default"
					>
						{link.label}
					</a>
				{/each}
			</nav>
		</div>
	</div>
</footer>
