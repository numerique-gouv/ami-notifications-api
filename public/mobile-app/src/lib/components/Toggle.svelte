<script lang="ts">
  import DOMPurify from 'dompurify';
  import Pictogram from '$lib/components/Pictogram.svelte';
  import { ariaHideDecorativeEmoji } from '$lib/emoji';
  import { type ToggleTag } from '$lib/types/components/toggletag';

  interface Props {
    id: string;
    label: string;
    isChecked: boolean;
    isLastChild?: boolean;
    onChangeAction: (id: string, checked: boolean) => void;
    onRemoveAction?: (id: string) => void;
    tags?: ToggleTag[];
    pictogram?: string;
  }
  let {
    id,
    label,
    isChecked,
    isLastChild = false,
    onChangeAction,
    onRemoveAction,
    tags = [],
    pictogram = '',
  }: Props = $props();

  // universes description

  const universesDescription: Record<string, string> = {
    'particulier-employeur':
      'Recours à domicile à une garde d’enfant, une aide ménagère etc.',
    association: 'Membre du bureau',
  };
</script>

<div class:last-child={isLastChild} class="fr-toggle fr-py-1w fr-toggle--border-bottom">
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
      <span class="fr-mr-2w am-pictogram-64">
        <Pictogram id={pictogram} />
      </span>
    {/if}
    <span>
      {@html DOMPurify.sanitize(label)}
      {#if universesDescription[id]}
        <span class="fr-hint-text fr-mt-0">{universesDescription[id]}</span>
      {/if}
    </span>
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

    &.last-child {
      box-shadow: none;
    }
    label.fr-toggle__label {
      display: flex;
      align-items: center;
      position: relative;
      &:before {
        display: flex;
        position: absolute;
        right: -2rem;
        margin: 0;
      }
      &:after {
        position: absolute;
        top: auto;
        right: -1rem;
        left: auto;
      }
    }

    .fr-hint-text {
      display: block;
    }
    .tags-container {
      display: flex;
      flex-direction: column;
    }
  }
</style>
