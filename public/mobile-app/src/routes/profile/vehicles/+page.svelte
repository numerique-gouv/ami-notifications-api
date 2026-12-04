<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIGoto } from '$lib/ami-navigation';
  import Card from '$lib/components/Card.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import type { VehiclesData as VehiclesDataType } from '$lib/user-data';

  const backUrl: string = '/#/profile';
  let vehiclesData: VehiclesDataType | null | undefined = $state();

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }

    vehiclesData = userStore.connected.getVehicles();
    console.log(vehiclesData);
    if (vehiclesData === undefined) {
      AMIGoto('/silent-login-ami-fi?data-mode=vehicles');
      return;
    }
  });
</script>

<svelte:head>
  <title>Mes véhicules</title>
</svelte:head>

<NavWithBackButton title="Mes véhicules" {backUrl} />

<div
  class="fr-container vehicles-content-container fr-pt-14w"
  data-testid="vehicles-data"
>
  {#if !vehiclesData}
    <div class="fr-py-2w image-wrapper">
      <img src="/remixicons/driving-license-new.svg" alt="">
    </div>

    <p>
      Ajouter vos véhicules grâce à leur <strong>certificat d’immatriculation</strong>
      pour voir remonter ici leurs informations (carte grise, immatriculation,
      caractéristiques techniques).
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
    {#each vehiclesData as vehicleData}
      <Card
        id="profile-vehicles-owner"
        title="{vehicleData.caracteristiques_techniques_vehicule.marque} {vehicleData.caracteristiques_techniques_vehicule.denomination_commerciale}"
      >
        {vehicleData.donnees_immatriculation_vehicule.numero_immatriculation}

        <button
          type="button"
          class="fr-btn fr-icon-add-line fr-btn--icon-left fr-btn--tertiary"
          onclick={() => AMIGoto(`/#/profile/vehicles/registration-number/${vehicleData.donnees_immatriculation_vehicule.numero_immatriculation}`)}
          data-testid="details-vehicle-button"
          aria-label="Détails du véhicule"
        >
          Détails du véhicule
        </button>
      </Card>
    {/each}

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
