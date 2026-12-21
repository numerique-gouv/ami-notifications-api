<script lang="ts">
  interface Props {
    id: string;
  }
  let { id }: Props = $props();

  const pictos = import.meta.glob(
    '/node_modules/@gouvfr/dsfr/dist/artwork/pictograms/*/*.svg',
    { eager: true, query: '?no-inline', import: 'default' }
  );
  let href = $derived(
    pictos[`/node_modules/@gouvfr/dsfr/dist/artwork/pictograms/${id}.svg`]
  );
</script>

<svg
  data-label={id}
  class="fr-artwork am-pictogram"
  aria-hidden="true"
  viewBox="0 0 80 80"
  width="80px"
  height="80px"
>
  <use class="fr-artwork-decorative" href="{href}#artwork-decorative"></use>
  <use class="fr-artwork-minor" href="{href}#artwork-minor"></use>
  <use class="fr-artwork-major" href="{href}#artwork-major"></use>
</svg>
