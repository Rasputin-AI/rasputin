<script lang="ts">
	import { mode, setMode } from 'mode-watcher';
	import { user } from '$lib/shared/stores';
	import { CircleMediumSvg, LogoutSvg } from '~ui/lib/assets';
	import { Popup } from '~ui/lib/components';

	interface Props {
		open: boolean;
		anchor: HTMLElement;
	}

	let { open = $bindable(false), anchor }: Props = $props();

	const themeOptions = [
		{ value: 'dark', label: 'Dark' },
		{ value: 'light', label: 'Light' },
	] as const;
</script>

<Popup
  {open}
  {anchor}
  onClose={() => (open = false)}
>
  <div class="min-w-[256px] p-1">
    <div class="px-2 py-1">
      <span class="truncate text-sm font-medium text-foreground-default"
        >{$user?.email}</span
      >
    </div>

    <div role="separator" class="-mx-1 my-1 h-px bg-border-overlay"></div>

    <div role="group">
      <div class="px-2 py-1.5 text-xs text-foreground-lighter">Theme</div>
      <div role="group" class="flex flex-col gap-y-0.5">
        {#each themeOptions as option (option.value)}
          <button
            type="button"
            role="menuitemradio"
            aria-checked={mode.current === option.value}
            onclick={() => setMode(option.value)}
            class="relative flex w-full cursor-pointer items-center rounded-sm py-1.5 pr-2 pl-8 text-xs text-foreground-light transition-colors outline-none select-none hover:bg-background-overlay-hover focus:bg-background-overlay-hover"
          >
            <span
              class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center"
            >
              {#if mode.current === option.value}
                <CircleMediumSvg />
              {/if}
            </span>
            {option.label}
          </button>
        {/each}
      </div>
    </div>

    <div role="separator" class="-mx-1 my-1 h-px bg-border-overlay"></div>

    <button
      onclick={() => user.logout()}
      class="flex w-full cursor-pointer items-center gap-x-2 rounded-sm px-2 py-1.5 text-xs text-foreground-light transition-colors outline-none select-none hover:bg-background-overlay-hover focus:bg-background-overlay-hover"
    >
      <LogoutSvg />
      Logout
    </button>
  </div>
</Popup>
