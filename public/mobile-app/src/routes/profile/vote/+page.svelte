<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIGoto } from '$lib/ami-navigation';
  import Card from '$lib/components/Card.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import SideMenu from '$lib/components/SideMenu.svelte';
  import type { SideMenuItem } from '$lib/side-menu';
  import { userStore } from '$lib/state/User.svelte';
  import { formatShortDate } from '$lib/utils';
  import { buildVoteData, type VoteData } from '$lib/voteMock';

  const backUrl: string = '/#/profile';
  const CHECK_DEMARCHE_URL = 'https://situation.elections.interieur.gouv.fr/';
  const POLLING_STATION_UPDATE_URL = 'https://inscription.elections.interieur.gouv.fr/';

  const sideMenuEntries: SideMenuItem[] = $state([
    {
      url: 'https://www.maprocuration.gouv.fr/',
      title: 'Demande de procuration',
      id: 'procuration',
      desc: 'Forces de l’ordre et consulat',
    },
    {
      url: 'https://inscription.elections.interieur.gouv.fr/',
      title: 'Demande d’inscription en ligne sur les listes électorales',
      id: 'inscription',
      desc: 'Mairie de Colombes',
    },
    {
      url: 'https://situation.elections.interieur.gouv.fr/',
      title: 'Vérifier votre inscription électorale et votre bureau de vote',
      id: 'verification',
      desc: 'Ministère de l’Intérieur',
    },
  ]);

  let voteData: VoteData = $state() as VoteData;

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }
    voteData = buildVoteData();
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
  <title>Mon profil</title>
</svelte:head>

<NavWithBackButton title="Ma situation électorale" {backUrl} />

<div class="fr-container vote-content-container fr-pt-14w" data-testid="vote-data">
  {#if !voteData}
    <div class="fr-py-2w image-wrapper">
      <img src="/remixicons/city-hall.svg" alt="">
    </div>

    <p>
      Vérifier <strong>votre inscription électorale</strong> et
      <strong>votre bureau de vote</strong> pour voir s’afficher ici votre situation
      électorale.
    </p>

    <button
      type="button"
      class="fr-btn fr-btn--lg am-btn-w100"
      onclick={goToDemarche}
      data-testid="external-item-button"
    >
      Vérifier mon inscription
    </button>
  {:else}
    <Card
      id="profile-vote"
      iconClassName="fr-icon-account-circle-line fr-mr-1w am-icon-20"
      title="Mes informations"
    >
      <ul class="fr-raw-list">
        <li class="fr-mb-2w profile-info">
          <p class="fr-mb-0">
            <span class="fr-mb-1w profile-info-label"
              >Votre numéro national d’{voteData.voterLabel}&nbsp;:</span
            >
            {#if voteData.nationalNumber}
              <b>{voteData.nationalNumber}</b>
            {/if}
          </p>
        </li>
        <li class="fr-mb-2w profile-info">
          <p class="fr-mb-0">
            <span class="fr-mb-1w profile-info-label">Votre bureau de vote&nbsp;:</span>
            {#if voteData.pollingStationNumber}
              Bureau n° {voteData.pollingStationNumber}
              <br>
            {/if}
            {#if voteData.pollingStationName}
              <b>{voteData.pollingStationName}</b>
              <br>
            {/if}
            {#if voteData.pollingStationAddress}
              <b>{voteData.pollingStationAddress}</b>
              <br>
            {/if}
            {#if voteData.pollingStationOrder}
              numéro d’ordre <b>{voteData.pollingStationOrder}</b>
              <br>
            {/if}
          </p>
        </li>
        <li class="fr-mb-2w profile-info">
          <p class="fr-mb-0 fr-text--xs fr-text-mention--grey">
            Informations fournies par l’Insee, mises à jour {formattedDate()}
          </p>
        </li>
      </ul>

      <button
        type="button"
        class="fr-btn fr-icon-edit-line fr-btn--icon-left fr-btn--tertiary"
        onclick={() => AMIGoto(POLLING_STATION_UPDATE_URL)}
        data-testid="modification-vote-button"
        aria-label="Modifier mon bureau de vote"
      >
        Modifier
      </button>
    </Card>
  {/if}

  <SideMenu sideMenus={sideMenuEntries} />
</div>

<style>
  .vote-content-container {
    .image-wrapper {
      text-align: center;
    }

    span.profile-info-label {
      display: block;
    }
  }
</style>
