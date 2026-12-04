<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIGoto } from '$lib/ami-navigation';
  import Card from '$lib/components/Card.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import { userStore } from '$lib/state/User.svelte.js';
  import { formatShortDate } from '$lib/utils';

  const backUrl: string = '/#/profile/vehicles';
  const CHECK_DEMARCHE_URL = 'https://situation.elections.interieur.gouv.fr/';
  const POLLING_STATION_UPDATE_URL = 'https://inscription.elections.interieur.gouv.fr/';

  let vehicleData: {} = $state() as {};

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }
    vehicleData = {};
  });

  const goToDemarche = () => {
    AMIGoto(CHECK_DEMARCHE_URL);
  };

  const formattedDate = (): string => {
    const date = new Date();
    const nowDay = formatShortDate(date);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `le ${nowDay} à ${hours}:${minutes}`;
  };
</script>

<svelte:head>
  <title>Mon véhicule</title>
</svelte:head>

<NavWithBackButton title="Mon véhicule" {backUrl} />

<div class="fr-container vehicle-content-container fr-pt-14w" data-testid="vehicle-data">
  {#if !vehicleData}
    <div class="fr-py-2w image-wrapper">
      <img src="/remixicons/driving-license-new.svg" alt="">
    </div>

    <p>
      Ajouter vos véhicules grâce à leur <strong>certificat d’immatriculation</strong> pour
      voir remonter ici leurs informations (carte grise, immatriculation, caractéristiques techniques).
    </p>

    <button
      type="button"
      class="fr-btn fr-btn--lg am-btn-w100"
      onclick={goToDemarche}
      data-testid="external-item-button"
    >
      Ajouter un véhicule
    </button>
  {:else}
    <Card
      id="profile-vehicle-owner"
      iconClassName="fr-icon-account-circle-line fr-mr-1w am-icon-20"
      title="Propriétaire"
    >
      <ul class="fr-raw-list">
        <li class="fr-mb-2w profile-info">
          <p class="fr-mb-0">
            <span class="fr-mb-1w profile-info-label">Identité&nbsp;:</span>
            Coucou
          </p>
        </li>
        <li class="fr-mb-2w profile-info">
          <p class="fr-mb-0 fr-text--xs fr-text-mention--grey">
            Informations fournies par , mises à jour {formattedDate()}
          </p>
        </li>
      </ul>

      <button
        type="button"
        class="fr-btn fr-icon-edit-line fr-btn--icon-left fr-btn--tertiary"
        onclick={() => AMIGoto(POLLING_STATION_UPDATE_URL)}
        data-testid="modification-vehicle-button"
        aria-label="Modifier mon bureau de vehicle"
      >
        Modifier
      </button>
    </Card>
  {/if}
</div>

<style>
  .vehicle-content-container {
    .image-wrapper {
      text-align: center;
    }

    span.profile-info-label {
      display: block;
    }
  }
</style>
