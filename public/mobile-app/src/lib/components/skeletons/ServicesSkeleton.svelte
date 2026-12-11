<div aria-hidden="true" class="skeleton">
  <div class="skeleton-tabs am-tabs">
    <ul
      class="fr-raw-list skeleton-tabs__list"
      role="tablist"
      aria-label="Navigation par onglets des services"
    >
      <li role="presentation">
        <button
          type="button"
          id="skeleton-tab-6497"
          class="skeleton-tabs__tab fr-m-0 fr-text--sm fr-text--regular"
          tabindex="0"
          aria-selected="true"
        >
          Démarches et outils
        </button>
      </li>
      <li role="presentation">
        <button
          type="button"
          id="skeleton-tab-6496"
          class="skeleton-tabs__tab fr-m-0 fr-text--sm fr-text--regular"
          tabindex="-1"
          aria-selected="false"
        >
          Trouver de l’aide
        </button>
      </li>
    </ul>
    <div
      id="skeleton-tab-6497-panel"
      class="skeleton-tabs__panel"
      role="tabpanel"
      aria-labelledby="skeleton-tab-6497"
      tabindex="0"
    >
      {#each Array(10).keys() as i}
        <div class="service-line">
          <div class="line1"></div>
          <div class="line2"></div>
        </div>
      {/each}
    </div>
  </div>
</div>
<style>
  .skeleton {
    .skeleton-tabs__list {
      align-items: stretch;
      display: flex;
      margin: -4px 0;
      min-height: 3rem;
      order: 1;
      overflow-x: auto;
      padding: 4px 0.75rem;
      width: 100%;
      z-index: 1;

      li {
        width: 100%;
      }
    }

    .skeleton-tabs__tab {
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

    .service-line {
      padding: 1.5rem 0;
      border-bottom: 1px solid #dddddd;
    }
    .line1 {
      background: #ececfe;
      width: 100%;
      height: 1rem;
      margin-bottom: 0.875rem;
    }
    .line2 {
      background: #f5f5fe;
      width: 65%;
      height: 1rem;
    }
  }
</style>
