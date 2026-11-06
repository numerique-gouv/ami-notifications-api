<script lang="ts">
  import { onMount } from 'svelte';
  import { monthName } from '$lib/agenda';
  import { AMIGoto } from '$lib/ami-navigation';
  import Card from '$lib/components/Card.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import type { FoyerData as FoyerDataType } from '$lib/user-data';
  import { formatShortDate } from '$lib/utils';

  let backUrl: string = '/#/profile';
  let foyerData: FoyerDataType | null | undefined = $state();

  const formatTimestamp = (string: string) => {
    const date = new Date(string);
    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    };
    return `${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', timeOptions)}`;
  };

  const monthNameFromNumber = (number: number) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(number - 1);
    return monthName(date).toLowerCase();
  };

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }
    foyerData = userStore.connected.getFoyer();
    if (foyerData === undefined) {
      AMIGoto('/silent-login-ami-fi?data-mode=foyer');
      return;
    }
  });
</script>

<svelte:head>
  <title>Mon foyer</title>
</svelte:head>

{#if typeof(foyerData) === 'undefined'}
  <div class="fr-container foyer-undefined" data-testid="foyer-undefined">
    <h1 class="fr-h3">Récupération des données de votre foyer...</h1>
    <div class="image-wrapper">
      <img src="/remixicons/family.svg" alt="">
    </div>
  </div>
<!-- nothing -->
{:else}
  <NavWithBackButton title="Mon foyer" {backUrl} allowHistoryBack={false} />

  <div
    class="fr-container profile-content-container fr-pt-14w"
    data-testid="foyer-data"
  >
    {#if !foyerData}
      <div class="fr-container" data-testid="foyer-null">
        <div class="image-wrapper">
          <img src="/remixicons/family.svg" alt="">
        </div>

        <p>
          Les informations concernant votre foyer <strong>connues de la CAF</strong>
          (enfant, quotient familial) devraient remonter ici.
        </p>
      </div>
    {:else}
      {#if foyerData.enfants}
        <Card
          id="profil-foyer"
          iconClassName="fr-icon-parent-line fr-mr-1w am-icon-20"
          title="Mon foyer"
        >
          <p class="fr-mb-1w">
            Enfants :
            {#if foyerData.enfants.length === 0}
              pas d’enfants
            {/if}
          </p>
          {#if foyerData.enfants}
            <ul class="fr-raw-list">
              {#each foyerData.enfants as item}
                <li class="fr-mb-1w">
                  <strong>{item.prenoms} {item.nom_usage || item.nom_naissance}</strong>
                  <br>
                  {#if item.sexe == 'M'}
                    né
                  {:else}
                    née
                  {/if}
                  le <strong>{formatShortDate(item.date_naissance)}</strong>
                </li>
              {/each}
            </ul>
          {/if}

          {#if foyerData.timestamp}
            <p class="fr-mb-0 am-text-mention-grey">
              Informations fournies par la CAF, mises à jour le
              {formatTimestamp(foyerData.timestamp)}.
            </p>
          {/if}
        </Card>
      {/if}

      {#if foyerData.quotient_familial && foyerData.quotient_familial.fournisseur}
        <Card
          id="profil-qf"
          iconClassName="fr-icon-calculator-line fr-mr-1w am-icon-20"
          title="Quotient familial"
        >
          <ul class="fr-raw-list">
            <li>Organisme : <strong
              >{#if foyerData.quotient_familial.fournisseur == "CNAF"}
                CAF
              {:else}
                {foyerData.quotient_familial.fournisseur}
              {/if}</strong
            ></li>
            <li>
              Montant du QF : <strong>{foyerData.quotient_familial.valeur} €</strong>
            </li>
            <li>Mois concerné : <strong
              >{monthNameFromNumber(foyerData.quotient_familial.mois)}
              {foyerData.quotient_familial.annee}</strong
            ></li>
            <li>Mois de calcul : <strong
              >{monthNameFromNumber(foyerData.quotient_familial.mois_calcul)}
              {foyerData.quotient_familial.annee_calcul}</strong
            ></li>
          </ul>
          {#if foyerData.timestamp}
            <p class="fr-mt-2w fr-mb-0 am-text-mention-grey">
              Informations fournies par la
              {foyerData.quotient_familial.fournisseur}, mises à jour le
              {formatTimestamp(foyerData.timestamp)}.
            </p>
          {/if}
        </Card>
      {/if}
    {/if}
  </div>
{/if}
<style>
  .image-wrapper {
    padding: 1rem 0 2rem 0;
    text-align: center;
  }
  .am-text-mention-grey {
    font-size: 0.875rem;
  }
  .foyer-undefined {
    padding-top: 2rem;
  }
</style>
