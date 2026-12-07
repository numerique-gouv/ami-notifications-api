<script lang="ts">
  import { onMount } from 'svelte';
  import { flip } from 'svelte/animate';
  import { afterNavigate } from '$app/navigation';
  import Toast from '$lib/components/Toast.svelte';
  import { toastStore } from '$lib/state/toast.svelte';

  let aboveMenu = $state(false);
  let aboveWelcomePageFooter = $state(false);

  onMount(async () => {
    const div = document.getElementById('toasts-container-a11y');
    div?.addEventListener('focusout', clearVocalMessages);
  });

  afterNavigate(() => {
    aboveMenu = document.getElementById('menu-footer') ? true : false;
  });

  const clearVocalMessages = async () => {
    toastStore.vocalMessages = [];
  };
</script>

<div
  aria-atomic="true"
  aria-live="polite"
  id="toasts-container-a11y"
  class="fr-sr-only"
  tabindex="-1"
  data-testid="toasts-container-a11y"
>
  {#if toastStore.vocalMessages}
    {#each toastStore.vocalMessages as vocalMessage}
      <p>{vocalMessage}</p>
    {/each}
  {/if}
</div>

{#if toastStore.toasts.length}
  <div
    class="toasts {aboveMenu ? 'above-menu' : ''} {aboveWelcomePageFooter ?  'above-welcome-page-footer' : ''}"
  >
    {#each toastStore.toasts as toast (toast.id)}
      <div animate:flip={{ duration: 200 }}>
        <Toast
          id="{toast.id}"
          title="{toast.title}"
          toastType="{toast.toastType}"
          duration="{toast.duration}"
          hasCloseLink="{toast.hasCloseLink}"
        />
      </div>
    {/each}
  </div>
{/if}

<style>
  .toasts {
    position: fixed;
    bottom: 1rem;
    z-index: 3;
    margin: 0 1rem;
    width: calc(100% - 2rem);
    &.above-menu {
      bottom: 5.25rem;
    }
    &.above-welcome-page-footer {
      bottom: 3.5rem;
    }
  }
</style>
