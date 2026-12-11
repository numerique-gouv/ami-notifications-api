<script lang="ts">
  import DOMPurify from 'dompurify';
  import Pictogram from '$lib/components/Pictogram.svelte';
  import { ariaHideDecorativeEmoji } from '$lib/emoji';
  import { type ToggleTag } from '$lib/types/components/toggletag';

  interface Props {
    id: string;
    label: string;
    isChecked: boolean;
    onChangeAction: (id: string, checked: boolean) => void;
    onRemoveAction?: (id: string) => void;
    tags?: ToggleTag[];
    pictogram?: string;
  }
  let {
    id,
    label,
    isChecked,
    onChangeAction,
    onRemoveAction,
    tags = [],
    pictogram = '',
  }: Props = $props();
</script>

<div class="fr-toggle fr-pt-2w fr-toggle--border-bottom">
  <input
    type="checkbox"
    class="fr-toggle__input"
    id={id}
    aria-describedby="toggle-messages toggle-hint"
    checked={isChecked}
    onchange={(e) => onChangeAction((e.target as HTMLInputElement).id, (e.target as HTMLInputElement).checked)}
    data-testid="{id}"
  >
  <label class="fr-toggle__label fr-pr-4w" for={id}>
    {#if pictogram}
      <Pictogram id={pictogram} />
    {/if}
    {@html DOMPurify.sanitize(label)}
  </label>
  <div class="tags-container">
    {#each tags as tag (tag.id)}
      {#if tag.removable}
        <button
          class="fr-tag fr-mt-1w fr-tag--dismiss"
          type="button"
          aria-label="Retirer {tag.label}"
          id={tag.id}
          onclick={(e) => onRemoveAction?.((e.target as HTMLInputElement).id)}
          data-testid="{tag.id}"
        >
          {tag.label}
        </button>
      {:else}
        <p
          class="fr-tag fr-mt-1w fr-background-action-low--blue-france fr-text-action-high--blue-france"
        >
          {@html ariaHideDecorativeEmoji(tag.label)}
        </p>
      {/if}
    {/each}
  </div>
</div>

<style lang="scss">
  .fr-toggle {
    display: block;
    label.fr-toggle__label {
      display: block;
      position: relative;
      &:before {
        display: flex;
        position: absolute;
        right: -2rem;
        margin: 0;
      }
      &:after {
        position: absolute;
        left: auto;
        right: -1rem;
      }
    }
    .tags-container {
      display: flex;
      flex-direction: column;
    }
  }
</style>
