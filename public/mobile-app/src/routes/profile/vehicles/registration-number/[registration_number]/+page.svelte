<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIGoto } from '$lib/ami-navigation';
  import Card from '$lib/components/Card.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import type {
    VehicleData as VehicleDataType,
    VehiclesData as VehiclesDataType,
  } from '$lib/user-data';
  import { formatDateFullMonth, formatShortDate } from '$lib/utils';

  const backUrl: string = '/#/profile/vehicles';
  let { params } = $props();
  let registration_number = '';
  let vehicleData: VehicleDataType | undefined = $state();

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }
    registration_number = params.registration_number;
    let vehiclesData: VehiclesDataType | null | undefined;
    vehiclesData = userStore.connected.getVehicles();
    vehiclesData.forEach((item) => {
      if (
        item.donnees_immatriculation_vehicule.numero_immatriculation ===
        registration_number
      ) {
        vehicleData = item;
      }
    });
    console.log($state.snapshot(vehicleData));
  });

  const formattedBirthDate = (): string => {
    const day = vehicleData?.identite_particulier.jour_date_naissance;
    const month = vehicleData?.identite_particulier.mois_date_naissance;
    const year = vehicleData?.identite_particulier.annee_date_naissance;
    return formatDateFullMonth(`${year}-${month}-${day}`);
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

<div
  class="fr-container vehicle-content-container fr-pt-14w"
  data-testid="vehicle-data"
>
  <Card
    id="profile-vehicle-owner"
    iconClassName="fr-icon-account-circle-line fr-mr-1w am-icon-20"
    title="Propriétaire"
  >
    <ul class="fr-raw-list">
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w profile-info-label">Identité&nbsp;:</span>
          <b>
            {vehicleData?.identite_particulier.prenom}
            {vehicleData?.identite_particulier.nom}
          </b>
          <br>
          {vehicleData?.identite_particulier.sexe_etat_civil === 'F' ? "née" : "né"} le
          <b> {formattedBirthDate()} </b> à
          <b> {vehicleData?.identite_particulier.code_departement_naissance}</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w profile-info-label">Adresse&nbsp;:</span>
          <b
            >{vehicleData?.adresse_particulier.num_voie}
            {vehicleData?.adresse_particulier.type_voie}
            {vehicleData?.adresse_particulier.libelle_voie}</b
          >
          <br>
          {#if vehicleData?.adresse_particulier.etage_escalier_appartement}
            <b>{vehicleData?.adresse_particulier.etage_escalier_appartement}</b>
            <br>
          {/if}
          <b
            >{vehicleData?.adresse_particulier.code_postal_ville}
            {vehicleData?.adresse_particulier.libelle_commune}</b
          >
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Statut&nbsp;:</span>
          <b>{vehicleData?.statut_rattachement} de la carte grise</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Cotitulaire&nbsp;:</span>
          <b>?</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Date de rattachement&nbsp;:</span>
          <b>?</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0 fr-text--xs fr-text-mention--grey">
          Informations fournies par France Titres, mises à jour {formattedDate()}
        </p>
      </li>
    </ul>

    <button
      type="button"
      class="fr-btn fr-icon-edit-line fr-btn--icon-left fr-btn--tertiary"
      onclick={() => AMIGoto('/')}
      data-testid="modification-vehicle-owner-button"
      aria-label="Modifier les informations de propriétaire du vehicle"
    >
      Modifier
    </button>
  </Card>

  <Card
    id="profile-vehicle-owner"
    iconClassName="fr-icon-car-line fr-mr-1w am-icon-20"
    title="Immatriculation"
  >
    <ul class="fr-raw-list">
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Numéro d’immatriculation&nbsp;:</span>
          <b>{vehicleData?.donnees_immatriculation_vehicule.numero_immatriculation}</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Date de première immatriculation&nbsp;:</span>
          <b
            >{vehicleData?.donnees_immatriculation_vehicule.date_premiere_immatriculation}</b
          >
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w"
            >Date du certificat d’immatriculation actuel&nbsp;:</span
          >
          <b>?</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Numéro d’identification du véhicule (VIN)&nbsp;:</span>
          <b>?</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Numéro de formule de la carte grise&nbsp;:</span>
          <b>?</b>
        </p>
      </li>

      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0 fr-text--xs fr-text-mention--grey">
          Informations fournies par France Titres, mises à jour {formattedDate()}
        </p>
      </li>
    </ul>

    <button
      type="button"
      class="fr-btn fr-icon-edit-line fr-btn--icon-left fr-btn--tertiary"
      onclick={() => AMIGoto('/')}
      data-testid="modification-vehicle-owner-button"
      aria-label="Modifier les informations de propriétaire du vehicle"
    >
      Modifier
    </button>
  </Card>

  <Card
    id="profile-vehicle-owner"
    iconClassName="fr-icon-tools-line fr-mr-1w am-icon-20"
    title="Caractéristiques techniques"
  >
    <ul class="fr-raw-list">
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Marque&nbsp;:</span>
          <b>{vehicleData?.caracteristiques_techniques_vehicule.marque}</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Modèle (dénomination commerciale)&nbsp;:</span>
          <b
            >{vehicleData?.caracteristiques_techniques_vehicule.denomination_commerciale}</b
          >
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Genre&nbsp;:</span>
          <b>
            {vehicleData?.caracteristiques_techniques_vehicule.genre_national.label}(
            {vehicleData?.caracteristiques_techniques_vehicule.genre_national.code})
          </b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Carrosserie&nbsp;:</span>
          <b>?</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Énergie&nbsp;:</span>
          <b
            >{vehicleData?.caracteristiques_techniques_vehicule.type_carburant.label}</b
          >
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Cylindrée&nbsp;:</span>
          <b>{vehicleData?.caracteristiques_techniques_vehicule.cylindree} cm³</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Puissance réelle&nbsp;:</span>
          <b>?</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Puissance fiscale&nbsp;:</span>
          <b>?</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Émissions de CO2&nbsp;:</span>
          <b>{vehicleData?.caracteristiques_techniques_vehicule.taux_co2} g/km</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Nombre de places assises&nbsp;:</span>
          <b>?</b>
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Poids total autorisé en charge&nbsp;:</span>
          <b
            >{vehicleData?.caracteristiques_techniques_vehicule.masse_charge_maximale}
            kg</b
          >
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Norme antipollution&nbsp;:</span>
          <b
            >{vehicleData?.caracteristiques_techniques_vehicule.classe_environnementale.code}</b
          >
        </p>
      </li>
      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0">
          <span class="fr-mb-1w">Vignette Crit’Air&nbsp;:</span>
          <b>?</b>
        </p>
      </li>

      <li class="fr-mb-2w profile-info">
        <p class="fr-mb-0 fr-text--xs fr-text-mention--grey">
          Informations fournies par France Titres, mises à jour {formattedDate()}
        </p>
      </li>
    </ul>

    <button
      type="button"
      class="fr-btn fr-icon-edit-line fr-btn--icon-left fr-btn--tertiary"
      onclick={() => AMIGoto('/')}
      data-testid="modification-vehicle-owner-button"
      aria-label="Modifier les informations de propriétaire du vehicle"
    >
      Modifier
    </button>
  </Card>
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
