<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIGoto } from '$lib/ami-navigation';
  import Card from '$lib/components/Card.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import type { VehiclesData as VehiclesDataType } from '$lib/user-data';
  import {toastStore} from "$lib/state/toast.svelte";

  const backUrl: string = '/#/profile';
  let vehiclesData: VehiclesDataType | null | undefined = $state();

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }

    localStorage.setItem('vehicles_registration_numbers', JSON.stringify('TM-001-YB,FC-123-AB'));
    vehiclesData = userStore.connected.getVehicles();
    if (vehiclesData === undefined) {
      const vehicles_registration_numbers = JSON.parse(localStorage.getItem('vehicles_registration_numbers') || '');
      AMIGoto(
        `/silent-login-ami-fi?data-mode=vehicles&data-fc-endpoint=${vehicles_registration_numbers}`
      );
      return;
    }
  });

  const removeVehicleFromLocalStorage = registration_number => {
    let vehicles_registration_numbers = JSON.parse(localStorage.getItem('vehicles_registration_numbers') || '');
    let array = vehicles_registration_numbers.split(',');
    let index = array.indexOf(registration_number);
    if (index !== -1) {
      array.splice(index, 1);
    }
    vehicles_registration_numbers = array.join(',');
    localStorage.setItem('vehicles_registration_numbers', vehicles_registration_numbers);
  };

  const removeVehicleFromVehiclesData = registration_number => {
    let indexToRemove = null;
    vehiclesData = userStore.connected.getVehicles();
    console.log($state.snapshot(vehiclesData));
    vehiclesData.forEach((item, index) => {
      if (
        item.donnees_immatriculation_vehicule.numero_immatriculation ===
        registration_number
      ) {
        indexToRemove = index;
      }
    });
    let index = vehiclesData.indexOf(indexToRemove);
    if (index !== -1) {
      vehiclesData.splice(indexToRemove, 1);
    }
  };

  const deleteVehicle = (registration_number) => {
    removeVehicleFromLocalStorage(registration_number);
    removeVehicleFromVehiclesData(registration_number);
    toastStore.addToast(`Véhicule ${registration_number} bien supprimé !`, 'success', 3000, false);
  };

  const triggerApiCall = () => {
    userStore.connected.setVehicles(null);
    const vehicles_registration_numbers = JSON.parse(localStorage.getItem('vehicles_registration_numbers') || '');
    console.log(vehicles_registration_numbers);
    AMIGoto(
      `/silent-login-ami-fi?data-mode=vehicles&data-fc-endpoint=${vehicles_registration_numbers}`
    );
  };
</script>

<svelte:head>
  <title>Mes véhicules</title>
</svelte:head>

<NavWithBackButton title="Mes véhicules" {backUrl} allowHistoryBack={false} />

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
        id="profile-vehicles-owner-{vehicleData.donnees_immatriculation_vehicule.numero_immatriculation}"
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

        <button
          type="button"
          class="fr-btn fr-icon-add-line fr-btn--icon-left fr-btn--tertiary"
          onclick={() => deleteVehicle(vehicleData.donnees_immatriculation_vehicule.numero_immatriculation)}
          data-testid="delete-vehicle-button"
          aria-label="Supprimer le véhicule"
        >
          Supprimer le véhicule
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

  <button
    type="button"
    class="fr-btn fr-icon-add-line fr-btn--icon-left fr-btn--tertiary"
    onclick={triggerApiCall}
    data-testid="trigger-api-call"
    aria-label="trigger-api-call"
  >
    Trigger API call
  </button>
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
