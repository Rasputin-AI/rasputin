<script lang="ts">
	import { GithubLogo } from '$lib/shared/github';
	import type { GithubInstallationRepo } from '~core/data-types';
	import { CheckSvg, ChevronDownSvg, PlusSvg, SearchSvg } from '~ui/lib/assets';
	import { Popup } from '~ui/lib/components';

	interface Props {
		repos: GithubInstallationRepo[];
		value?: string | null;
		placeholder?: string;
		disabled?: boolean;
		loading?: boolean;
		onAddRepositories: () => void;
	}

	let {
		repos,
		value = $bindable(null),
		placeholder = 'Choose GitHub repository',
		disabled = false,
		loading = false,
		onAddRepositories,
	}: Props = $props();

	let open = $state<boolean>(false);
	let search = $state<string>('');
	let anchorEl = $state<HTMLDivElement>();
	let buttonEl = $state<HTMLButtonElement>();

	const showAccount = $derived(new Set(repos.map((repo) => repo.account_login)).size > 1);

	const filteredRepos = $derived(
		repos.filter((repo) => {
			const query = search.trim().toLowerCase();
			if (!query) return true;
			return (
				repo.full_name.toLowerCase().includes(query) ||
				repo.account_login.toLowerCase().includes(query)
			);
		}),
	);

	const selectedRepo = $derived(repos.find((repo) => repo.full_name === value));
	const displayLabel = $derived(selectedRepo?.full_name ?? placeholder);
	const anchorWidth = $derived(open && buttonEl ? buttonEl.offsetWidth : 0);

	const selectRepo = (fullName: string) => {
		value = fullName;
		open = false;
		search = '';
	};

	const handleAddRepositories = () => {
		open = false;
		search = '';
		onAddRepositories();
	};
</script>

<div bind:this={anchorEl} class="w-fit">
  <button
    bind:this={buttonEl}
    type="button"
    {disabled}
    onclick={() => !disabled && !loading && (open = !open)}
    aria-haspopup="listbox"
    aria-expanded={open}
    class="flex h-8.5 w-65.25 justify-between max-w-65.25 items-center gap-2 rounded-md border border-border-default bg-background-control px-2.5 text-left text-sm transition-colors hover:border-border-strong focus:border-border-strong focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
  >
    <div class="flex items-center gap-2">
      <GithubLogo class="{selectedRepo ? 'opacity-100' : 'opacity-80'} size-3.5 shrink-0" />
      <span
        class={[
          "max-w-48 truncate",
          selectedRepo ? "text-foreground-default" : "text-foreground-muted",
        ].join(" ")}
      >
        {loading ? "Loading repositories…" : displayLabel}
      </span>
    </div>
    <ChevronDownSvg class="size-4 shrink-0 text-foreground-lighter" />
  </button>
</div>

<Popup
  open={open && !!anchorEl}
  anchor={anchorEl}
  onClose={() => {
    open = false;
    search = "";
  }}
  align="end"
  side="bottom"
>
  <div style:width="{Math.max(anchorWidth, 280)}px">
    <div class="border-b border-border-default p-1.5">
      <label class="relative flex min-w-0 items-center overflow-hidden">
        <SearchSvg
          class="pointer-events-none absolute left-2 size-3.5 text-foreground-lighter"
        />
        <input
          type="search"
          bind:value={search}
          placeholder="Search repositories"
          class="h-7 w-full min-w-0 rounded-md border border-border-default bg-background-control py-1 pr-2 pl-7 text-xs text-foreground-default placeholder:text-foreground-muted focus:border-border-strong focus:outline-none"
        />
      </label>
    </div>

    <div
      role="listbox"
      class="flex max-h-48 flex-col gap-0.5 overflow-y-auto p-1"
    >
      {#if filteredRepos.length === 0}
        <p class="px-2 py-3 text-center text-xs text-foreground-lighter">
          No repositories found
        </p>
      {:else}
        {#each filteredRepos as repo (repo.full_name)}
          <button
            type="button"
            role="option"
            aria-selected={value === repo.full_name}
            onclick={() => selectRepo(repo.full_name)}
            class={[
              "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
              value === repo.full_name
                ? "bg-background-alternative-200 font-medium text-foreground-default"
                : "text-foreground-light hover:bg-background-overlay-hover hover:text-foreground-default",
            ].join(" ")}
          >
            <span class="min-w-0 flex-1 truncate">{repo.full_name}</span>
            {#if showAccount}
              <span class="shrink-0 text-foreground-lighter">
                {repo.account_login}
              </span>
            {/if}
            {#if value === repo.full_name}
              <CheckSvg class="size-3.5 shrink-0" />
            {/if}
          </button>
        {/each}
      {/if}
    </div>

    <div class="border-t border-border-default p-1">
      <button
        type="button"
        onclick={handleAddRepositories}
        class="flex gap-1 cursor-pointer w-full items-center rounded-md px-2 py-1.5 text-xs font-medium text-foreground-light transition-colors hover:bg-background-overlay-hover hover:text-foreground-default"
      >
        <PlusSvg />
        Add GitHub repositories
      </button>
    </div>
  </div>
</Popup>
