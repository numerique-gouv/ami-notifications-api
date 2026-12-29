<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIGoto } from '$lib/ami-navigation';
  import ServicesItemModal from '$lib/components/modal/ServicesItemModal.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import ServicesItem from '$lib/components/ServicesItem.svelte';
  import SideMenu from '$lib/components/SideMenu.svelte';
  import type { Followup } from '$lib/followup';
  import { buildFollowupFromLocalStorage } from '$lib/followup';
  import type { ServicesItem as Item, Services, Universe } from '$lib/services';
  import { buildServicesFromLocalStorage } from '$lib/services';
  import type { SideMenuItem } from '$lib/side-menu';
  import { userStore } from '$lib/state/User.svelte';
  import { slugify } from '$lib/utils';

  let { params } = $props();

  let backUrl: string = '/#/services';
  let universe: Universe | null = $state(null);
  let followup: Followup | null = $state(null);
  let organismsEntries: SideMenuItem[] = $state([]);
  let stepsItems: Item[] = $state([]);
  let catalogItems: Item[] = $state([]);

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }

    const services: Services = await buildServicesFromLocalStorage();
    followup = await buildFollowupFromLocalStorage();
    universe = services.findUniverse(params.universe_id);
    if (!universe) {
      AMIGoto(backUrl);
      return;
    }
    universe.organisms.forEach((organism) => {
      organismsEntries.push({
        url: organism.url,
        title: organism.title,
        id: slugify(organism.title),
      });
    });
    stepsItems = services.getStepsForUniverse(universe.id);
    catalogItems = services.getCatalogForUniverse(universe.id);
  });

  const goToService = async (service: Item) => {
    const url = await service.getServiceUrl();
    AMIGoto(url, service.with_silent_login);
  };
</script>

<svelte:head>
  <title>Univers{universe ? ` - ${universe.title}` : ''}</title>
</svelte:head>

{#if universe}
  <div class="universe fr-px-2w">
    <NavWithBackButton title="Je suis {universe.title.toLowerCase()}" {backUrl} />
    <div class="universe-container fr-pt-14w fr-pb-14w" data-testid="universe">
      {#if organismsEntries.length}
        <h2 class="fr-h5 fr-mb-3v">Mes organismes</h2>
        <div data-testid="organisms">
          <SideMenu sideMenus={organismsEntries} />
        </div>
      {/if}
      {#if stepsItems.length}
        <h2 class="fr-h5 fr-mb-0">Comment faire si ... ?</h2>

        <nav class="fr-sidemenu fr-mb-3w fr-mx-0 am-sidemenu cfsi-sidemenu">
          <div class="fr-sidemenu__inner">
            <ul class="fr-sidemenu__list" data-testid="steps">
              {#each stepsItems as steps}
                <li class="fr-sidemenu__item">
                  <button
                    class="fr-sidemenu__btn fr-pl-0 fr-pr-4w am-text--smbold  {steps.icon} {steps.icon ? 'fr-tag--icon-left': ''}"
                    type="button"
                    data-testid="service-{steps.id}"
                    onclick={() => goToService(steps)}
                  >
                    {steps.title}
                    <span
                      aria-hidden="true"
                      class="icon fr-icon-arrow-right-s-line am-color-blue"
                    ></span>
                  </button>
                </li>
              {/each}
            </ul>
          </div>
        </nav>
      {/if}
      {#if catalogItems.length}
        <h2 class="fr-h5 fr-mb-0">Démarches et outils</h2>
        <nav
          class="fr-sidemenu fr-mx-0 am-sidemenu services-sidemenu"
          aria-labelledby="fr-sidemenu-title"
        >
          <div class="fr-sidemenu__inner">
            <div id="fr-sidemenu-wrapper">
              <ul class="fr-sidemenu__list" data-testid="catalog">
                {#each catalogItems as item, i}
                  <ServicesItem
                    item={item}
                    hasNonArchivedItems={followup?.hasNonArchivedItems(item.partner_id, item.item_type) || false}
                    goToService={(item) => goToService(item)}
                    index="services-items-{i}"
                  />
                  <ServicesItemModal item={item} index="services-items-{i}" />
                {/each}
              </ul>
            </div>
          </div>
        </nav>
      {/if}
    </div>
  </div>
{/if}

<style>
  .universe {
  }
</style>
