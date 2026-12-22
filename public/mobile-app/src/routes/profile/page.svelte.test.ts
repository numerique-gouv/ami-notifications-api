import { render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as envModule from '$env/static/public';
import * as AMINavigationMethods from '$lib/ami-navigation';
import * as APIAnnuaireSPMethods from '$lib/api-annuaire-sp';
import * as personalDataConsentMethods from '$lib/personal-data-consent';
import { PersonalDataConsent } from '$lib/personal-data-consent';
import { userStore } from '$lib/state/User.svelte';
import {
  mockUserIdentityWithPreferredUsername,
  mockUserInfo,
  mockUserInfoWithPreferredUsername,
} from '$tests/utils';
import Page from './+page.svelte';

describe('/+page.svelte', () => {
  beforeEach(() => {
    vi.mock('$env/static/public', async (importOriginal) => {
      const original = (await importOriginal()) as Record<string, unknown>;
      return Promise.resolve({
        ...original,
        PUBLIC_FEATURE_FLAG_MES_VEHICULES_ENABLED: 'true',
      });
    });
    vi.spyOn(APIAnnuaireSPMethods, 'retrieveMairie').mockResolvedValue(null);
  });
  test('user has to be connected', async () => {
    // Given
    const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

    // When
    render(Page);

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('/#/login');
    });
  });

  test('profile page displays the proper user info', async () => {
    // Given
    await userStore.login(mockUserInfo);

    // When
    render(Page);

    // Then
    await waitFor(() => {
      const initial = screen.getByTestId('initial');
      expect(initial).toHaveTextContent('A');
      const fullName = screen.getByTestId('fullname');
      expect(fullName).toHaveTextContent('Angela Claire Louise DUBOIS');
    });
  });

  test('profile page displays the proper user info - with preferred username and email', async () => {
    // Given
    localStorage.setItem(
      'user_identity',
      JSON.stringify(mockUserIdentityWithPreferredUsername)
    );
    await userStore.login(mockUserInfoWithPreferredUsername);
    expect(userStore.connected).not.toBeNull();

    // When
    render(Page);

    // Then
    await waitFor(() => {
      const initial = screen.getByTestId('initial');
      expect(initial).toHaveTextContent('P');
      const fullName = screen.getByTestId('fullname');
      expect(fullName).toHaveTextContent('Pierre DUBOIS');
    });
  });

  describe('"Mes véhicules" menu entry', () => {
    test('should display "Mes véhicules" menu entry when feature flag is set', async () => {
      // Given
      vi.mocked(envModule).PUBLIC_FEATURE_FLAG_MES_VEHICULES_ENABLED = 'true';

      await userStore.login(mockUserInfo);

      // When
      render(Page);

      // Then
      await waitFor(() => {
        const vehiclesSidemenu = screen.getByTestId('sidemenu-button-vehicles');
        expect(vehiclesSidemenu).toHaveTextContent('Mes véhicules');
      });
    });

    test('should not display "Mes véhicules" menu entry when feature flag is not set', async () => {
      // Given
      vi.mocked(envModule).PUBLIC_FEATURE_FLAG_MES_VEHICULES_ENABLED = 'false';

      await userStore.login(mockUserInfo);

      // When
      const { container } = render(Page);

      // Then
      await waitFor(() => {
        expect(container).not.toHaveTextContent('Mes véhicules');
      });
    });
  });

  test('should display the personal-data-consent block when user has not given consent', async () => {
    // Given
    await userStore.login(mockUserInfo);

    const apiPersonalDataConsent = { consent_datetime: null };
    const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
    vi.spyOn(personalDataConsentMethods, 'buildPersonalDataConsent').mockResolvedValue(
      personalDataConsent
    );

    // When
    render(Page);

    // Then
    await waitFor(() => {
      const profile = screen.getByTestId('profile');
      expect(profile).toHaveTextContent('Personnaliser votre profil');
      const personalDataConsentBlock = screen.getByTestId(
        'personal-data-consent-block'
      );
      expect(personalDataConsentBlock).toHaveTextContent('Personnaliser votre profil');
    });
  });

  test('should not display the personal-data-consent block when user has given consent', async () => {
    // Given
    await userStore.login(mockUserInfo);

    const apiPersonalDataConsent = {
      consent_datetime: new Date('2026-02-02T14:54:28'),
    };
    const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
    vi.spyOn(personalDataConsentMethods, 'buildPersonalDataConsent').mockResolvedValue(
      personalDataConsent
    );

    // When
    render(Page);

    // Then
    await waitFor(() => {
      const profile = screen.getByTestId('profile');
      expect(profile).not.toHaveTextContent('Personnaliser votre profil');
    });
  });
});
