<script lang="ts">
  import { onMount } from 'svelte';
  import { PUBLIC_FEATURE_FLAG_UNIVERSES_ENABLED } from '$env/static/public';
  import { AMIGoto } from '$lib/ami-navigation';
  import NavWithBackButton from '$lib/components/NavWithBackButton.svelte';
  import SideMenu from '$lib/components/SideMenu.svelte';
  import type { SideMenuItem } from '$lib/side-menu';
  import { userStore } from '$lib/state/User.svelte';

  let backUrl: string = '/';

  let sideMenuEntries: SideMenuItem[] = $state([
    {
      url: '/#/preferences/consents',
      title: 'Suivi des démarches',
      id: 'consents',
    },
    {
      url: '/#/preferences/notifications',
      title: 'Notifications',
      id: 'notifications',
    },
    {
      url: '/#/preferences/zones',
      title: 'Zones scolaires',
      id: 'zones',
    },
    {
      url: '/#/preferences/personal-data-consent',
      title: 'Consentement données personnelles',
      id: 'personal-data-consent',
    },
  ]);

  if (PUBLIC_FEATURE_FLAG_UNIVERSES_ENABLED === 'true') {
    sideMenuEntries.push({
      url: '/#/preferences/universes',
      title: 'Ma situation',
      id: 'universes',
    });
  }

  onMount(async () => {
    if (!userStore.connected) {
      AMIGoto('/#/login');
    }
  });
</script>

<svelte:head>
  <title>Préférences</title>
</svelte:head>

<div class="fr-container preferences-content-container" data-testid="preferences">
  <div class="preferences-content-container fr-pt-14w">
    <NavWithBackButton title="Préférences" {backUrl} />
    <SideMenu sideMenus={sideMenuEntries} />
  </div>
</div>
