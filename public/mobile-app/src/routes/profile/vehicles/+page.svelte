<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIGoto } from '$lib/ami-navigation';
  import Card from '$lib/components/Card.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import { formatShortDate } from '$lib/utils';

  const backUrl: string = '/#/profile';

  let vehiclesData: {} = $state() as {};

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }
    vehiclesData = localStorage.getItem('registration_number') || '';
  });

  const formattedDate = (): string => {
    const date = new Date();
    const nowDay = formatShortDate(date);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `le ${nowDay} à ${hours}:${minutes}`;
  };
</script>

<svelte:head>
  <title>Mes véhicules</title>
</svelte:head>

<NavWithBackButton title="Mes véhicules" {backUrl} />

<div class="fr-container vehicles-content-container fr-pt-14w" data-testid="vehicles-data">
  {#if !vehiclesData}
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
      onclick={() => AMIGoto('/#/profile/vehicles/add-vehicle')}
      data-testid="external-item-button"
    >
      Ajouter un véhicule
    </button>
  {:else}
    <Card
      id="profile-vehicles-owner"
      title="TODO"
    >
      {vehiclesData}
    </Card>

    <button
      type="button"
      class="fr-btn fr-icon-add-line fr-btn--icon-left fr-btn--tertiary"
      onclick={() => AMIGoto('/#/profile/vehicles/add-vehicle')}
      data-testid="add-vehicle-button"
      aria-label="Ajouter un véhicule"
    >
      Ajouter un véhicule
    </button>
  {/if}
</div>

<style>
  .vehicles-content-container {
    .image-wrapper {
      text-align: center;
    }

    span.profile-info-label {
      display: block;
    }
  }
</style>
