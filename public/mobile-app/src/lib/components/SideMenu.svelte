<script lang="ts">
  import { AMIGoto } from '$lib/ami-navigation';
  import Pictogram from '$lib/components/Pictogram.svelte';
  import type { SideMenuItem as Item } from '$lib/side-menu';

  interface Props {
    items: Item[];
    className?: string;
  }

  let { sideMenus, className = '' } = $props();
</script>

<div>
  <nav class="fr-sidemenu fr-mx-0 am-sidemenu {className ?? 'fr-mb-3w'}">
    <div class="fr-sidemenu__inner">
      <ul class="fr-sidemenu__list" data-testid="sidemenu">
        {#if sideMenus}
          {#each sideMenus as item}
            {#if item.isVisible !== false}
              <li class="fr-sidemenu__item" data-testid="sidemenu-item-{item.id}">
                <button
                  class="
                  fr-sidemenu__btn fr-pl-0 am-text--smbold
                  {item.iconClass}
                  {item.iconClass && 'fr-tag--icon-left'}
                  {item.tag ? 'fr-pr-9w': 'fr-pr-4w'} "
                  type="button"
                  data-testid="sidemenu-button-{item.id}"
                  onclick={() => AMIGoto(item.url)}
                >
                  {#if item.pictogram}
                    <span class="fr-mr-2w am-pictogram-64">
                      <Pictogram id={item.pictogram} />
                    </span>
                  {/if}
                  {#if item.logo}
                    <span class="fr-mr-2w am-img-40">
                      <img
                        class="fr-responsive-img am-img"
                        aria-hidden="true"
                        src={item.url.logo}
                        alt=""
                      >
                    </span>
                  {/if}
                  <span class="am-sidemenu-details">
                    {#if item.date}
                      <span
                        class="am-sidemenu-date fr-text--xs fr-text--regular fr-text-mention--grey"
                        >{item.date}
                      </span>
                    {/if}
                    <span class="am-sidemenu-label">{item.title}</span>
                    {#if item.desc}
                      <span
                        class="am-sidemenu-description fr-text--sm fr-text--regular fr-text-mention--grey"
                        >{item.desc}
                      </span>
                    {/if}
                  </span>
                  {#if item.tag}
                    <span
                      class="fr-tag fr-tag--sm fr-background-action-low--blue-france am-text--smbold"
                    >
                      {item.tag}
                    </span>
                  {/if}
                  <span
                    aria-hidden="true"
                    class="icon fr-icon-arrow-right-s-line am-color-blue"
                  ></span>
                </button>
              </li>
            {/if}
          {/each}
        {/if}
      </ul>
    </div>
  </nav>
</div>

<style lang="scss">

  .am-sidemenu {
    &.fr-sidemenu {
      .fr-sidemenu__btn {
        min-height: 4.5rem;

        &:before {
          margin-right: 0.5rem;
        }
      }

      .icon {
        position: absolute;
        right: 0;
        top: 50%;
        transform: translateY(-50%);
      }

      .am-sidemenu-details {
        display: flex;
        flex-direction: column;
      }

      .fr-tag {
        position: absolute;
        right: 1.75rem;
        top: 50%;
        transform: translateY(-50%);
      }

    }

    &.am-menu-univers {
      .fr-sidemenu__btn, .fr-sidemenu__link {
        padding: .5rem 1rem;
      }
    }
  }
</style>
