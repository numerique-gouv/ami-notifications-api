<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from '$lib/components/Icon.svelte';

  interface Props {
    id?: string;
    children?: Snippet;
    className?: string;
    iconClassName?: string;
    title: string;
  }
  let { children, iconClassName, className, id, title }: Props = $props();
</script>

<div {id} class="fr-card fr-p-3w fr-mb-2w fr-enlarge-link {className}">
  <div class="fr-card__body fr-p-0">
    <div class="fr-card__content fr-p-0 fr-m-0">
      {#if title}
        <h3 class="fr-card__title">
          <Icon className={iconClassName} />
          {title}
        </h3>
      {/if}
      <div class="fr-card__desc">{@render children?.()}</div>
    </div>
  </div>
</div>

<style>
  .fr-card__title {
    align-items: center;
    display: flex;
    flex-direction: row;
    margin-bottom: 1rem;
    font-size: 1rem;
  }

  .fr-card__desc {
    margin-top: 0;
  }
</style>
