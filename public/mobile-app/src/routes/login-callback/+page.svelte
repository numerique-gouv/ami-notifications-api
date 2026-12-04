<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import {
    PUBLIC_APP_URL,
    PUBLIC_FEATURE_FLAG_SILENT_FC_ENABLED,
  } from '$env/static/public';
  import { AMIGoto } from '$lib/ami-navigation';
  import { apiFetch } from '$lib/auth';
  import { emit } from '$lib/bridges/nativeBridge';
  import { initializeData, initializeLocalStorage } from '$lib/initializeDataFromAPI';
  import {
    authenticateWithPasskey,
    getPasskeyStatus,
    PasskeyBreakingError,
    PasskeyError,
    PasskeyNetworkError,
    registerPasskey,
  } from '$lib/passkey';
  import { toastStore } from '$lib/state/toast.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import * as telemetry from '$lib/telemetry';
  import { calcViewHeight } from '$lib/utils';

  const redirectLoggedInUser = (createdPasskey: boolean) => {
    initializeData();
    const passKeyParam = createdPasskey ? '?passkey_toast=true' : '';
    const redirect_param = page.url.searchParams.get('login_redirect');
    let url: string;
    if (redirect_param) {
      url = `/goto-redirect-url?url=${encodeURIComponent(redirect_param)}`;
    } else {
      const hash = page.url.searchParams.get('redirect_to_hash') || '';
      if (hash !== '') {
        url = `/#${hash}`;
      } else {
        url = `/${passKeyParam}#/welcome/zones`;
      }
    }
    emit('user_authentication_phase_completed', {
      goto_url: `${PUBLIC_APP_URL}${url}`,
    });
    AMIGoto(url);
  };

  const silent_fc_enabled = PUBLIC_FEATURE_FLAG_SILENT_FC_ENABLED === 'true';
  let hasWorkingPassKey: boolean = $state(true);
  let hasSuggestPasskeyCreationToday: boolean = $state(false);
  let alreadyHasPasskey: boolean = $state(false);

  onMount(async () => {
    try {
      initializeLocalStorage(page.url.searchParams);
      await userStore.buildUser();
      if (!userStore.connected) {
        AMIGoto('/#/login');
        return;
      }

      const dataNonce = page.url.searchParams.get('data-nonce');
      if (dataNonce) {
        const response = await apiFetch(`/api/v1/users/login-data?nonce=${dataNonce}`);
        const responseData = await response.json();
        if (Object.hasOwn(responseData, 'foyer')) {
          userStore.connected.setFoyer(responseData.foyer);
        }
        if (Object.hasOwn(responseData, 'vehicles')) {
          console.log('login-callback responseData', responseData);
          userStore.connected.setVehicles(responseData.vehicles);
        }
        redirectLoggedInUser(false);
        return;
      }

      telemetry.info('User logged in');
      hasWorkingPassKey = userStore.getHasWorkingPasskey();
      if (hasWorkingPassKey) {
        telemetry.info('User has working passkey');
      }

      hasSuggestPasskeyCreationToday = userStore.getHasSuggestPasskeyCreationToday();
      if (!silent_fc_enabled || hasWorkingPassKey || hasSuggestPasskeyCreationToday) {
        // if silent fc is not enabled,
        // if user has a working pass key,
        // or is we already asked the user to create a passkey today,
        // we directly redirect to homepage
        redirectLoggedInUser(false);
        return;
      }
      const passkeyStatus = await getPasskeyStatus();
      alreadyHasPasskey = passkeyStatus.has_passkey;

      calcViewHeight();
    } catch (error) {
      console.error(error);
      AMIGoto('/#/login');
    }
  });

  const passkeyError = () => {
    return toastStore.addToast(
      'Erreur lors de l’ajout de votre clé d’accès',
      'error',
      3000,
      false
    );
  };

  const usePasskeyError = () => {
    return toastStore.addToast(
      'Erreur lors de l’utilisation de votre clé d’accès',
      'error',
      3000,
      false
    );
  };

  const networkError = () => {
    return toastStore.addToast(
      'Problème de connexion Internet, veuillez réessayer',
      'error',
      3000,
      false
    );
  };

  const bypassPasskey = async () => {
    userStore.setLastPasskeyCreationSuggestion();
    telemetry.info('User skipped passkey generation');
    redirectLoggedInUser(false);
  };

  const createPasskey = async () => {
    try {
      await registerPasskey();
      userStore.setHasWorkingPasskey();
      telemetry.info('User added a passkey');
      redirectLoggedInUser(true);
    } catch (error) {
      if (error instanceof PasskeyError) {
        passkeyError();
      } else if (error instanceof PasskeyNetworkError) {
        networkError();
      }
    }
  };

  const usePasskey = async () => {
    try {
      await authenticateWithPasskey(true);
      userStore.setHasWorkingPasskey();
      telemetry.info('User used an existing passkey successfully after login');
      redirectLoggedInUser(true);
    } catch (error) {
      if (error instanceof PasskeyError || error instanceof PasskeyBreakingError) {
        usePasskeyError();
      } else if (error instanceof PasskeyNetworkError) {
        networkError();
      }
    }
  };
</script>

<svelte:head>
  <title>Connexion</title>
</svelte:head>

<div class="fr-container passkeys-full-page">
  {#if silent_fc_enabled && !hasWorkingPassKey && !hasSuggestPasskeyCreationToday}
    <div class="fr-grid-row fr-grid-row--middle fr-grid-row--center">
      <div class="image-wrapper">
        <img src="/icons/passkeys.svg" alt="">
      </div>

      <h1 class="fr-h4 fr-mb-1w">Une connexion simplifiée et sécurisée</h1>

      <p>
        Utiliser une clé d’accès pour vous connecter plus rapidement et de manière plus
        sécurisée qu’avec un mot de passe.
      </p>

      <div class="am-container-btns">
        <ul class="fr-raw-list">
          <li class="fr-mb-2w">
            <button
              onclick="{createPasskey}"
              data-testid="create-passkey-button"
              title="Ajouter une clé d’accès"
              type="button"
              class="fr-btn fr-btn--lg am-btn-w100"
            >
              Ajouter une clé d’accès
            </button>
          </li>
          {#if alreadyHasPasskey}
            <li class="fr-mb-2w">
              <button
                onclick="{usePasskey}"
                data-testid="use-passkey-button"
                title="Utiliser une clé d’accès existante"
                type="button"
                class="fr-btn fr-btn--secondary fr-btn--lg am-btn-w100"
              >
                Utiliser une clé d’accès existante
              </button>
            </li>
          {/if}
          <li class="fr-mb-2w">
            <button
              onclick="{bypassPasskey}"
              data-testid="bypass-passkey-button"
              type="button"
              class="fr-btn fr-btn--tertiary fr-btn--lg am-btn-w100"
            >
              Peut-être plus tard
            </button>
          </li>
        </ul>
      </div>
    </div>
  {/if}
</div>

<style>
  .passkeys-full-page {
    min-height: var(--app-vheight);
    display: flex;
    align-items: center;
  }

  .am-container-btns {
    width: 100%;
  }
</style>
