<script lang="ts">
  import { onMount } from 'svelte';
  import { PUBLIC_CURRENT_COMMIT_ID, PUBLIC_FAQ_URL } from '$env/static/public';
  import { AMIGoto } from '$lib/ami-navigation';
  import { getPlatform, getVersion } from '$lib/bridges/nativeInfos';
  import BottomModal from '$lib/components/modal/BottomModal.svelte';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import { getContactMailToUri, getContactUrl } from '$lib/contact';
  import { toastStore } from '$lib/state/toast.svelte';
  import { userStore } from '$lib/state/User.svelte';
  import { calcViewHeight } from '$lib/utils';

  let backUrl: string = '';
  let userFcHash: string = '';
  let userDebugFcHash: string = '';
  let platform = getPlatform();
  let version = getVersion();

  onMount(async () => {
    if (!userStore.connected) {
      userFcHash = '<non connecté>';
      userDebugFcHash = userFcHash;
      backUrl = '/#/login';
    } else {
      userFcHash = localStorage.getItem('user_fc_hash') || '<error>';
      userDebugFcHash = userFcHash.substring(0, 9);
      backUrl = '/#/help-center';
    }

    calcViewHeight();
  });
</script>

<svelte:head>
  <title>Contact</title>
</svelte:head>

<div class="fr-container contact-page">
  <NavWithBackButton title="Nous contacter" {backUrl} />

  <div class="contact-page-wrapper fr-pt-14w">
    <div class="image-wrapper">
      <img class="contact-icon" src="/icons/community.svg" alt="">
    </div>

    <p>
      Une <b>question</b>, une <b>suggestion</b> ou un <b>problème technique</b>&nbsp;?
      Nous sommes là pour vous aider.
    </p>

    <div class="contact-us-wrapper">
      <ul class="fr-btns-group">
        <li>
          <button
            id="go-to-faq-button"
            class="fr-btn fr-btn--lg am-btn-w100"
            type="button"
            data-testid="go-to-faq-button"
            onclick={() => AMIGoto(PUBLIC_FAQ_URL)}
          >
            Lire les questions fréquentes
          </button>
        </li>
        <li>
          <button
            id="contact-us-button"
            class="fr-btn fr-btn--lg fr-btn--secondary am-btn-w100"
            type="button"
            data-testid="contact-us-button"
            onclick={() => window.location.href = getContactMailToUri(userFcHash)}
          >
            Envoyer un message à l’équipe
          </button>
        </li>
      </ul>
    </div>
  </div>

  <p
    class="fr-m-2w fr-text--xs am-text-mention-grey debug-infos"
    data-testid="debug-infos"
  >
    version :
    {#if platform && version}
      {platform} {version} ·
    {/if}
    {PUBLIC_CURRENT_COMMIT_ID} - {userDebugFcHash}
  </p>
</div>

<style>
  .contact-page {
    min-height: var(--app-vheight);
    display: flex;
    flex-direction: column;
    .contact-page-wrapper {
      flex: 1;
      padding-top: 7rem;
      .image-wrapper {
        display: flex;
        justify-content: center;
        margin-bottom: 1.5rem;
      }
    }
    .debug-infos {
      text-align: center;
    }
  }
</style>
