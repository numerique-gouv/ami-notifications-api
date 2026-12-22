<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIGoto } from '$lib/ami-navigation';
  import Card from '$lib/components/Card.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import { toastStore } from '$lib/state/toast.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import type { VehicleData } from '$lib/user-data';
  import {
    removeVehicleFromLocalStorage,
    removeVehicleFromVehiclesData,
  } from '$lib/vehicles';

  const backUrl: string = '/#/profile';
  let vehiclesData: Map<string, VehicleData> | undefined = $state();
  let fetchingData: boolean = $state(false);

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }

    const pending_vehicle: string = localStorage.getItem('pending_vehicle') || '';
    vehiclesData = userStore.connected.getVehicles();

    if (pending_vehicle && vehiclesData) {
      if (vehiclesData.has(pending_vehicle)) {
        const vehiclesDataKeys = vehiclesData.keys();
        if (vehiclesDataKeys) {
          const pending_vehicles_registration_numbers: string =
            localStorage.getItem('pending_vehicles_registration_numbers') || '';
          localStorage.setItem(
            'vehicles_registration_numbers',
            pending_vehicles_registration_numbers
          );
          localStorage.removeItem('pending_vehicles_registration_numbers');
          localStorage.removeItem('pending_vehicle');

          toastStore.addToast(
            `Véhicule ${pending_vehicle} bien ajouté !`,
            'success',
            3000,
            false
          );
        }
      } else {
        toastStore.addToast(
          `Véhicule ${pending_vehicle} n'a pas pu être ajouté`,
          'error',
          3000,
          false
        );
      }
    }
  });

  const deleteVehicle = (registration_number: string) => {
    removeVehicleFromLocalStorage(registration_number);
    removeVehicleFromVehiclesData(registration_number);
    vehiclesData = userStore.connected?.getVehicles();

    toastStore.addToast(
      `Véhicule ${registration_number} bien supprimé !`,
      'success',
      3000,
      false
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
  {#if fetchingData}
    <div class="fr-container vehicles-undefined" data-testid="vehicles-undefined">
      <h1 class="fr-h3">Récupération des données de vos véhicules...</h1>
      <div class="image-wrapper">
        <img src="/remixicons/driving-license-new.svg" alt="">
      </div>
    </div>
  <!-- nothing -->

  {:else if !fetchingData}
    {#if !vehiclesData || vehiclesData.size === 0}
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
      {#each vehiclesData.entries() as [key, vehicleData]}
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
  {/if}
</div>

<style>
  .vehicles-undefined {
    padding-top: 2rem;
  }
  .image-wrapper {
    padding: 1rem 0 2rem 0;
    text-align: center;
  }
  span.profile-info-label {
    display: block;
  }
</style>
