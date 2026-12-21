<script lang="ts">
  import { onMount } from 'svelte';
  import {
    PUBLIC_SKELETON_DEBUG_DELAY,
    PUBLIC_SP_ANNUAIRE_URL,
    PUBLIC_SP_ORIENTEUR_URL,
    PUBLIC_SP_SEARCH_URL,
  } from '$env/static/public';
  import { AMIGoto } from '$lib/ami-navigation';
  import ServicesItemModal from '$lib/components/modal/ServicesItemModal.svelte';
  import Navigation from '$lib/components/Navigation.svelte';
  import ServicesItem from '$lib/components/ServicesItem.svelte';
  import SideMenu from '$lib/components/SideMenu.svelte';
  import ServicesSkeleton from '$lib/components/skeletons/ServicesSkeleton.svelte';
  import type { Followup } from '$lib/followup';
  import { buildFollowup } from '$lib/followup';
  import type { ServicesItem as Item, Services } from '$lib/services';
  import { buildServices } from '$lib/services';
  import type { SideMenuItem } from '$lib/side-menu';
  import { skeletonDebugDelay } from '$lib/skeleton';
  import { userStore } from '$lib/state/User.svelte';

  let services: Services | null = $state(null);
  let followup: Followup | null = $state(null);
  let universesEntries: SideMenuItem[] = $state([]);

  const waitForPageData = async () => {
    await skeletonDebugDelay();
    [followup, services] = await Promise.all([buildFollowup(), buildServices()]);
    services.universes.forEach((universe) => {
      if (userStore.connected?.identity.preferences.universes.includes(universe.id)) {
        universesEntries.push({
          url: universe.url,
          title: universe.title,
          pictogram: universe.pictogram,
          id: universe.id,
        });
      }
    });
  };

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }
  });

  const goToService = async (service: Item) => {
    const url = await service.getServiceUrl();
    AMIGoto(url, service.with_silent_login);
  };

  const goToSearch = async () => {
    AMIGoto('/#/services/search');
  };

  const goToUniversesPreferences = async () => {
    AMIGoto('/#/preferences/universes');
  };
</script>

<svelte:head>
  <title>Services</title>
</svelte:head>

<Navigation currentItem="services" />

<div class="services">
  <div class="fr-pt-3w fr-px-2w services--title">
    <h1 class="fr-h2 fr-mb-1w">Services</h1>
  </div>

  <form class="search-form fr-px-2w">
    <div class="fr-fieldset__element fr-p-0 fr-mb-1w">
      <button
        type="button"
        class="fr-btn fr-btn--tertiary-no-outline am-btn-search"
        onclick={goToSearch}
        data-testid="add-address"
      >
        Rechercher un service
      </button>
      <div inert class="fr-input-wrap fr-icon-search-line">
        <input
          class="fr-input"
          id="search-input"
          type="text"
          data-testid="search-input"
          onfocus={goToSearch}
        >
      </div>
    </div>
  </form>

  {#await waitForPageData()}
    <ServicesSkeleton />
  {:then pageDataLoaded}
    <div class="fr-tabs fr-tabs--viewport-width am-tabs">
      <ul
        class="fr-tabs__list"
        role="tablist"
        aria-label="Navigation par onglets des services"
      >
        <li role="presentation">
          <button
            type="button"
            id="tab-6497"
            class="fr-tabs__tab fr-m-0 fr-text--sm fr-text--regular"
            tabindex="0"
            role="tab"
            aria-selected="true"
            aria-controls="tab-6497-panel"
          >
            Démarches et outils
          </button>
        </li>
        <li role="presentation">
          <button
            type="button"
            id="tab-6496"
            class="fr-tabs__tab fr-m-0 fr-text--sm fr-text--regular"
            tabindex="-1"
            role="tab"
            aria-selected="false"
            aria-controls="tab-6496-panel"
          >
            Trouver de l’aide
          </button>
        </li>
      </ul>
      <div
        id="tab-6497-panel"
        class="fr-tabs__panel"
        role="tabpanel"
        aria-labelledby="tab-6497"
        tabindex="0"
      >
        <div class="services--container" data-testid="services">
          {#if services && services.hasAnyUniverses()}
            <div class="am-univers-flex-btw">
              <h2 class="fr-h5 fr-mb-0">Pour moi</h2>
              <div class="universes-set">
                <button
                  type="button"
                  class="fr-btn fr-btn--tertiary fr-icon-settings-3-line fr-btn--icon-left"
                  onclick={goToUniversesPreferences}
                  data-testid="set-universes"
                  aria-label="Choisir mes univers"
                  disabled={!universesEntries.length}
                >
                  Gérer
                </button>
              </div>
            </div>
            {#if universesEntries.length}
              <div data-testid="universes">
                <SideMenu
                  className="fr-mb-2w am-menu-univers"
                  sideMenus={universesEntries}
                />
              </div>
            {:else}
              <div class="fr-mb-2w fr-pt-2w universes-init">
                <button
                  type="button"
                  class="fr-btn fr-btn--lg fr-btn--secondary"
                  onclick={goToUniversesPreferences}
                  data-testid="init-universes"
                  aria-label="Choisir mes univers"
                >
                  Préciser ma situation
                </button>
              </div>
            {/if}
            <h2 class="fr-h5 fr-mb-0">Pour tout le monde</h2>
          {/if}
          <nav
            class="fr-sidemenu am-sidemenu services-sidemenu"
            aria-labelledby="fr-sidemenu-title"
          >
            <div class="fr-sidemenu__inner">
              <div id="fr-sidemenu-wrapper">
                <ul class="fr-sidemenu__list">
                  {#if services && services.catalog.length}
                    {#each services.catalog as item, i}
                      <ServicesItem
                        item={item}
                        hasNonArchivedItems={followup?.hasNonArchivedItems(item.partner_id, item.item_type) || false}
                        goToService={(item) => goToService(item)}
                        index="services-items-{i}"
                      />
                      <ServicesItemModal item={item} index="services-items-{i}" />
                    {/each}
                  {/if}
                </ul>
              </div>
            </div>
          </nav>
          {#if PUBLIC_SP_SEARCH_URL}
            <button
              type="button"
              class="fr-btn fr-btn--secondary am-btn-w100"
              onclick={()=> AMIGoto(PUBLIC_SP_SEARCH_URL)}
            >
              Voir toutes les démarches
            </button>
          {/if}
        </div>
      </div>
      <div
        id="tab-6496-panel"
        class="fr-tabs__panel fr-tabs__panel--selected"
        role="tabpanel"
        aria-labelledby="tab-6496"
        tabindex="0"
        data-testid="sos"
      >
        <h2 class="fr-h5 fr-mb-2w fr-pt-1w">SOS, j’ai un problème !</h2>
        {#if services && services.sos.length}
          <div class="am-container-sos">
            {#each services.sos as sos}
              <button
                type="button"
                class="fr-tag fr-mb-2w fr-mr-1w {sos.icon} {sos.icon ? 'fr-tag--icon-left': ''}"
                data-testid="service-{sos.id}"
                onclick={()=> goToService(sos)}
              >
                {sos.title}
              </button>
            {/each}
          </div>
        {/if}
        {#if PUBLIC_SP_ORIENTEUR_URL}
          <p class="fr-mb-4w">
            <button
              type="button"
              class="fr-link fr-icon-arrow-right-line fr-link--icon-right am-link-bordered"
              onclick={()=> AMIGoto(PUBLIC_SP_ORIENTEUR_URL)}
            >
              J’ai besoin d’aide sur un autre sujet
            </button>
          </p>
        {/if}

        <h2 class="fr-h5 fr-mb-1w">Comment faire si ... ?</h2>

        <nav class="fr-sidemenu am-sidemenu cfsi-sidemenu fr-mb-3w fr-mx-0">
          <div class="fr-sidemenu__inner">
            <ul class="fr-sidemenu__list" data-testid="steps">
              {#if services && services.steps.length}
                {#each services.steps as steps}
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
              {/if}
            </ul>
          </div>
        </nav>

        {#if PUBLIC_SP_ANNUAIRE_URL}
          <h2 class="fr-h5">Je recherche un service public, une administration </h2>

          <button
            type="button"
            class="fr-btn fr-btn--secondary am-btn-w100"
            onclick={() => AMIGoto(PUBLIC_SP_ANNUAIRE_URL)}
          >
            Accéder à l’annuaire
          </button>
        {/if}
      </div>
    </div>
  {/await}
</div>

<style>
  .services {
    margin-bottom: 68px;
    .fr-sidemenu.services-sidemenu {
      margin: 0 0 2rem;
    }

    .am-tabs {
      &.fr-tabs {
        box-shadow: none;
        &:before {
          box-shadow: none;
        }

        li {
          width: 100%;
        }
        .fr-tabs__tab {
          width: 100%;
          padding: 1rem 0.5rem;
          justify-content: center;

          &[aria-selected="true"]:not(:disabled) {
            background-image: linear-gradient(
              0deg,
              var(--border-active-blue-france),
              var(--border-active-blue-france)
            );
            background-position: 0 100%;
            background-repeat: no-repeat, no-repeat;
            transition: background-size 0s;
            background-size:
              100% 2px,
              0 0,
              0 0,
              0 0;
          }

          &:not([aria-selected="true"]) {
            background: var(--background-default-grey);
          }
        }
      }
      .fr-tabs__panel {
        transition: none;
      }
    }

    .am-container-sos {
      .fr-tag {
        text-align: left;
      }
    }

    .search-form {
      position: relative;
      .fr-input {
        box-shadow: inset 0 -3px 0 0 var(--border-action-high-blue-france);
      }
      .am-btn-search {
        position: absolute;
        top: 0;
        left: 1rem;
        width: calc(100% - 2rem);
        height: 100%;
        overflow: hidden;
        z-index: 5;
        color: var(--text-default-grey);
      }
    }

    /* univers */

    .am-univers-flex-btw {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
  }
</style>
