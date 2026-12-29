<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIBack, AMIGoto } from '$lib/ami-navigation';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import UniversesSkeleton from '$lib/components/skeletons/UniversesSkeleton.svelte';
  import Toggle from '$lib/components/Toggle.svelte';
  import type { Services } from '$lib/services';
  import { buildServices } from '$lib/services';
  import { skeletonDebugDelay } from '$lib/skeleton';
  import { userStore } from '$lib/state/User.svelte';

  let backUrl: string = '/#/preferences';
  let selectedUniverses: string[] = $state([]);

  let services: Services | null = $state(null);

  const waitForPageData = async () => {
    await skeletonDebugDelay();
    [services] = await Promise.all([buildServices()]);
  };

  const refreshPreferences = () => {
    if (!userStore.connected) {
      return;
    }
    selectedUniverses = userStore.connected.identity.preferences.universes;
  };

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }
    refreshPreferences();
  });

  const saveUniverses = async (id: string, checked: boolean) => {
    if (!userStore.connected) {
      return;
    }
    const preferences = userStore.connected.identity.preferences;
    if (checked) {
      preferences.addUniverse(id);
    } else {
      preferences.removeUniverse(id);
    }
    userStore.connected.setPreferences(preferences);
    refreshPreferences();
  };
</script>

<svelte:head>
  <title>Préférences - Ma situation</title>
</svelte:head>

<div class="universes fr-px-2w">
  <NavWithBackButton title="Ma situation" {backUrl} />
  {#await waitForPageData()}
    <UniversesSkeleton />
  {:then pageDataLoaded}
    <div class="universes-container fr-pt-12w fr-pb-14w" data-testid="universes">
      <p class="fr-mb-1w">
        Activer un univers pour accéder à son espace dédié et y retrouver les démarches
        et services associés
      </p>
      {#if services}
        <div class="am-list-universe">
          {#each services.universes as universe, index}
            <Toggle
              id={universe.id}
              label={universe.title}
              pictogram={universe.pictogram}
              isChecked={selectedUniverses.includes(universe.id)}
              isLastChild={index === services.universes.length - 1}
              onChangeAction={saveUniverses}
            />
          {/each}
        </div>
      {/if}
      <div class="fr-p-2w universes-footer">
        <button
          class="fr-btn fr-btn--secondary cancel-button am-btn-w100"
          type="button"
          onclick={() => AMIBack(backUrl)}
          data-testid="close-button"
        >
          Fermer
        </button>
      </div>
    </div>
  {/await}
</div>

<style>
  .universes {
    .universes-footer {
      z-index: 400;
      position: fixed;
      bottom: 0;
      left: 0;
      width: 100%;
      background-color: var(--background-lifted-grey);
      border-top: 1px solid var(--border-default-grey);
    }
  }
</style>
