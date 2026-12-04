<script lang="ts">
  import { onMount } from 'svelte';
  import { AMIBack, AMIGoto } from '$lib/ami-navigation';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import PageWrapper from '$lib/components/PageWrapper.svelte';
  import { toastStore } from '$lib/state/toast.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import { scrollToTarget } from '$lib/utils';

  let backUrl: string = '/#/profile/vehicles';
  let inputValue: string = $state('');
  let registrationNumberInputHasError: boolean = $state(false);

  onMount(() => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
      return;
    }
  });

  const cancel = () => {
    AMIBack(backUrl);
  };

  const submit = () => {
    if (userStore.connected && inputValue) {
      if (inputValue) {
        let vehicles_registration_numbers =
          localStorage.getItem('vehicles_registration_numbers') || '';

        if (vehicles_registration_numbers.includes(inputValue)) {
          toastStore.addToast(
            `Véhicule ${inputValue} a déjà été ajouté !`,
            'warning',
            3000,
            true
          );
          return;
        }

        if (vehicles_registration_numbers.length > 0) {
          vehicles_registration_numbers = `${vehicles_registration_numbers},${inputValue}`;
        } else {
          vehicles_registration_numbers = inputValue;
        }
        localStorage.setItem(
          'vehicles_registration_numbers',
          vehicles_registration_numbers
        );

        toastStore.addToast(
          `Véhicule ${inputValue} bien ajouté !`,
          'success',
          3000,
          false
        );
        AMIGoto(
          `/silent-login-ami-fi?data-mode=vehicles&data-fc-endpoint=${vehicles_registration_numbers}`
        );
      } else {
        registrationNumberInputHasError = true;
        return;
      }
    }
  };
</script>

<svelte:head>
  <title>Mon profil - Mes véhicules - Ajouter un véhicule</title>
</svelte:head>

<PageWrapper>
  {#snippet header()}
    <NavWithBackButton title="Ajouter un véhicule" {backUrl} />
  {/snippet}

  {#snippet content()}
    <div class="content-container" data-testid="container">
      <form autocomplete="on" novalidate onsubmit={submit}>
        <fieldset class="fr-fieldset fr-mb-3w">
          <div class="fr-fieldset__element fr-mb-0">
            <div
              class="fr-input-group autocomplete {registrationNumberInputHasError ? 'fr-input-group--error' : ''}"
            >
              <label class="fr-label" for="input">
                Numéro d’immatriculation
                <span class="fr-hint-text">Par exemple&nbsp;: AA-123-AA</span>
              </label>
              <input
                class="fr-input"
                id="input"
                type="text"
                bind:value={inputValue}
                data-testid="registrationNumber-input"
                autocomplete="registrationNumber"
                onfocus={scrollToTarget}
                aria-describedby="registrationNumber-error-message last-modif-registrationNumber"
              >

              <br>
              <br>
              <br>
              <span class="fr-hint-text"
                >(Données de test : TM-001-YB, TM-001-KB, TM-002-KB, TM-003-KB,
                TM-007-KB, TM-005-KB, TM-006-KB, TM-008-KB, YZ-191-YC, FC-123-AB,
                ZA-387-DK, ZA-378-DK, ZA-383-DK, FC-456-CD)</span
              >

              <div
                class="fr-messages-group"
                id="registrationNumber-error-message"
                aria-live="polite"
              >
                {#if registrationNumberInputHasError}
                  <p
                    id="registrationNumber-error"
                    class="fr-message fr-message--error"
                    data-testid="registrationNumber-error"
                  >
                    Le format du numéro d’immatriculation saisi n’est pas valide
                    (exemple&nbsp;: AA-123-AA)
                  </p>
                {/if}
              </div>
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  {/snippet}

  {#snippet footer()}
    <ul class="fr-btns-group action-buttons">
      <li>
        <button
          class="fr-btn fr-btn--secondary cancel-button"
          type="button"
          onclick={cancel}
          data-testid="cancel-button"
        >
          Annuler
        </button>
      </li>
      <li>
        <button
          class="fr-btn submit-button"
          type="button"
          disabled="{!inputValue}"
          onclick={submit}
          data-testid="submit-button"
        >
          Enregistrer
        </button>
      </li>
    </ul>
  {/snippet}
</PageWrapper>

<style>
  .content-container {
    form {
      div.autocomplete {
        position: relative;
        display: inline-block;
        width: 100%;
        span.fr-hint-text {
          margin-bottom: 0.25rem;
        }
        #input {
          max-height: 3.25rem;
          padding: 1rem;
          font-size: 1rem;
          line-height: 1.5rem;
          margin: 0;
        }
      }
    }
  }

  .action-buttons {
    background-color: var(--background-default-grey);
    display: flex;
    gap: 1rem;
    margin: 0;

    li {
      flex: 1;

      button {
        display: block;
        width: 100%;
        margin: 0;
      }
    }
  }
</style>
