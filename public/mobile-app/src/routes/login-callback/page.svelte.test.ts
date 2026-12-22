import { beforeEach, describe, expect, test, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import * as envModule from '$env/static/public';
import * as AMINavigationMethods from '$lib/ami-navigation';
import * as NativeBridgeMethods from '$lib/bridges/nativeBridge';
import * as franceConnectHelpers from '$lib/france-connect';
import * as initializeDataFromAPIMethods from '$lib/initializeDataFromAPI';
import * as notificationsMethods from '$lib/notifications';
import * as passkeyMethods from '$lib/passkey';
import { PasskeyBreakingError, PasskeyError, PasskeyNetworkError } from '$lib/passkey';
import { toastStore } from '$lib/state/toast.svelte';
import { userStore } from '$lib/state/User.svelte';
import { mockUserInfo } from '$tests/utils';
import Page from './+page.svelte';

vi.mock('@simplewebauthn/browser', () => ({
  startRegistration: vi.fn(),
}));

describe('/+page.svelte', () => {
  beforeEach(() => {
    vi.mock('$env/static/public', async (importOriginal) => {
      const original = (await importOriginal()) as Record<string, unknown>;
      return Promise.resolve({
        ...original,
        PUBLIC_FEATURE_FLAG_SILENT_FC_ENABLED: 'false',
      });
    });
    vi.mocked(envModule).PUBLIC_FEATURE_FLAG_SILENT_FC_ENABLED = 'false';
    userStore.connected = null;
  });

  test('should initialize data in localStorage when user is logged in', async () => {
    // Given
    const { page } = await import('$app/state');
    const mockSearchParams = new URLSearchParams();
    window.localStorage.setItem('user_data', 'fake-user-data');
    vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
    vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
    const spy = vi
      .spyOn(initializeDataFromAPIMethods, 'initializeLocalStorage')
      .mockResolvedValue();
    const initializeDataSpy = vi
      .spyOn(initializeDataFromAPIMethods, 'initializeData')
      .mockResolvedValue();

    vi.spyOn(AMINavigationMethods, 'AMIGoto').mockImplementation(() =>
      Promise.resolve()
    );

    // When
    render(Page);

    // Then
    await waitFor(async () => {
      expect(spy).toHaveBeenCalled();
      expect(initializeDataSpy).toHaveBeenCalled();
    });
  });

  test('should navigate to homepage when user has already logged in', async () => {
    // Given
    const { page } = await import('$app/state');
    const mockSearchParams = new URLSearchParams();
    window.localStorage.setItem('user_data', 'fake-user-data');
    vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
    vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
    vi.spyOn(initializeDataFromAPIMethods, 'initializeData').mockResolvedValue();
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());
    const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

    render(Page);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('/#/welcome/zones');
      expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
        goto_url: 'https://localhost:5173/#/welcome/zones',
      });
    });
  });

  test('should navigate to login screen when user is not logged in', async () => {
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());
    const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

    render(Page);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('/#/login');
      expect(spyEmit).not.toHaveBeenCalled();
    });
  });

  test('should navigate to URL in login_redirect parameter if given', async () => {
    // Given
    const { page } = await import('$app/state');
    const mockSearchParams = new URLSearchParams();
    mockSearchParams.set('login_redirect', 'https://www.example.org:signature');
    window.localStorage.setItem('user_data', 'fake-user-data');
    vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
    vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
    vi.spyOn(initializeDataFromAPIMethods, 'initializeData').mockResolvedValue();
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());
    const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

    // When
    render(Page);

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(
        '/goto-redirect-url?url=https%3A%2F%2Fwww.example.org%3Asignature'
      );
      expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
        goto_url:
          'https://localhost:5173/goto-redirect-url?url=https%3A%2F%2Fwww.example.org%3Asignature',
      });
    });
  });

  test('should grab data (and navigate to "foyer") if data-nonce is given with foyer nonce', async () => {
    // Given
    const { page } = await import('$app/state');
    await userStore.login(mockUserInfo);
    const mockSearchParams = new URLSearchParams();
    mockSearchParams.set('redirect_to_hash', '/profile/foyer');
    mockSearchParams.set('data-nonce', 'fake-foyer-nonce');
    window.localStorage.setItem('user_data', 'fake-user-data');
    window.localStorage.removeItem('user_data_foyer');
    vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
    vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
    vi.spyOn(initializeDataFromAPIMethods, 'initializeData').mockResolvedValue();
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());
    const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ foyer: { foo: 'bar' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    // When
    render(Page);

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('/#/profile/foyer');
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/v1/users/login-data?nonce=fake-foyer-nonce'
      );
      expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
        goto_url: 'https://localhost:5173/#/profile/foyer',
      });
      expect(window.localStorage.getItem('user_data_foyer'));
    });
  });

  test('should grab data (and navigate to "vehicles") if data-nonce is given with vehicles nonce', async () => {
    // Given
    const { page } = await import('$app/state');
    await userStore.login(mockUserInfo);
    const mockSearchParams = new URLSearchParams();
    mockSearchParams.set('redirect_to_hash', '/profile/vehicles');
    mockSearchParams.set('data-nonce', 'fake-vehicles-nonce');
    window.localStorage.setItem('user_data', 'fake-user-data');
    window.localStorage.removeItem('user_data_vehicles');
    vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
    vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
    vi.spyOn(initializeDataFromAPIMethods, 'initializeData').mockResolvedValue();
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());
    const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ vehicles: { foo: 'bar' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    // When
    render(Page);

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('/#/profile/vehicles');
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/v1/users/login-data?nonce=fake-vehicles-nonce'
      );
      expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
        goto_url: 'https://localhost:5173/#/profile/vehicles',
      });
      expect(window.localStorage.getItem('user_data_vehicles'));
    });
  });
});

// tests with passkeys enabled
describe('/+page.svelte - with passkey feature flag', () => {
  beforeEach(() => {
    vi.mock('$env/static/public', async (importOriginal) => {
      const original = (await importOriginal()) as Record<string, unknown>;
      return Promise.resolve({
        ...original,
        PUBLIC_FEATURE_FLAG_SILENT_FC_ENABLED: 'true',
      });
    });
    vi.mocked(envModule).PUBLIC_FEATURE_FLAG_SILENT_FC_ENABLED = 'true';
    vi.spyOn(passkeyMethods, 'getPasskeyStatus').mockResolvedValue({
      has_passkey: false,
    });
  });

  describe('passkey creation', async () => {
    test('should display passkey error toast on PasskeyError', async () => {
      // Given
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

      const spy = vi
        .spyOn(AMINavigationMethods, 'AMIGoto')
        .mockImplementation(() => Promise.resolve());
      vi.spyOn(passkeyMethods, 'registerPasskey').mockRejectedValue(new PasskeyError());
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      const spyToast = vi.spyOn(toastStore, 'addToast');

      // When
      render(Page);

      // Then
      await waitFor(async () => {
        const createPasskeyButton = screen.getByTestId('create-passkey-button');
        await fireEvent.click(createPasskeyButton);
        expect(spy).not.toHaveBeenCalled();
        expect(spyToast).toHaveBeenCalledWith(
          'Erreur lors de l’ajout de votre clé d’accès',
          'error',
          3000,
          false
        );
        expect(spyEmit).not.toHaveBeenCalledWith(
          'user_authentication_phase_completed',
          expect.anything()
        );
      });
    });
    test('should display network error toast on PasskeyNetworkError', async () => {
      // Given
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

      const spy = vi
        .spyOn(AMINavigationMethods, 'AMIGoto')
        .mockImplementation(() => Promise.resolve());
      vi.spyOn(passkeyMethods, 'registerPasskey').mockRejectedValue(
        new PasskeyNetworkError()
      );
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      const spyToast = vi.spyOn(toastStore, 'addToast');

      // When
      render(Page);

      // Then
      await waitFor(async () => {
        const createPasskeyButton = screen.getByTestId('create-passkey-button');
        await fireEvent.click(createPasskeyButton);
        expect(spy).not.toHaveBeenCalled();
        expect(spyToast).toHaveBeenCalledWith(
          'Problème de connexion Internet, veuillez réessayer',
          'error',
          3000,
          false
        );
        expect(spyEmit).not.toHaveBeenCalledWith(
          'user_authentication_phase_completed',
          expect.anything()
        );
      });
    });
    test('should create a passkey when appropriate button is clicked', async () => {
      // Given
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

      const spy = vi
        .spyOn(AMINavigationMethods, 'AMIGoto')
        .mockImplementation(() => Promise.resolve());
      vi.spyOn(passkeyMethods, 'registerPasskey').mockResolvedValue(undefined);
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      // When
      render(Page);

      // Then
      await waitFor(async () => {
        const createPasskeyButton = screen.getByTestId('create-passkey-button');
        await fireEvent.click(createPasskeyButton);
        // check user store registered that the user has a passkey
        expect(userStore.getHasWorkingPasskey()).toBe(true);

        expect(spy).toHaveBeenCalledWith('/?passkey_toast=true#/welcome/zones');
        expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
          goto_url: 'https://localhost:5173/?passkey_toast=true#/welcome/zones',
        });
      });
    });
  });

  describe('skip passkey creation', async () => {
    test('should bypass passkey creation if user clicks on bypass button', async () => {
      // Given
      vi.spyOn(notificationsMethods, 'retrieveNotifications').mockResolvedValue([]);
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
      expect(userStore.getHasSuggestPasskeyCreationToday()).toBe(false);

      const spy = vi
        .spyOn(AMINavigationMethods, 'AMIGoto')
        .mockImplementation(() => Promise.resolve());
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      // When
      render(Page);

      // Then
      await waitFor(async () => {
        const bypassPasskeyButton = screen.getByTestId('bypass-passkey-button');
        await fireEvent.click(bypassPasskeyButton);
        expect(spy).toHaveBeenCalledWith('/#/welcome/zones');
        expect(userStore.getHasSuggestPasskeyCreationToday()).toBe(true);
        expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
          goto_url: 'https://localhost:5173/#/welcome/zones',
        });
      });
    });

    test('should skip passkey creation if user already has one', async () => {
      // Given
      vi.spyOn(notificationsMethods, 'retrieveNotifications').mockResolvedValue([]);
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
      userStore.setHasWorkingPasskey();

      const spy = vi
        .spyOn(AMINavigationMethods, 'AMIGoto')
        .mockImplementation(() => Promise.resolve());
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      // When
      render(Page);

      // Then
      await waitFor(() => {
        expect(spy).toHaveBeenCalledWith('/#/welcome/zones');
        expect(screen.queryByTestId('create-passkey-button')).toBeNull();
        expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
          goto_url: 'https://localhost:5173/#/welcome/zones',
        });
      });
    });

    test('should skip passkey creation if we already asked it today', async () => {
      // Given
      vi.spyOn(notificationsMethods, 'retrieveNotifications').mockResolvedValue([]);
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
      userStore.setLastPasskeyCreationSuggestion();
      expect(userStore.getHasSuggestPasskeyCreationToday()).toBe(true);

      const spy = vi
        .spyOn(AMINavigationMethods, 'AMIGoto')
        .mockImplementation(() => Promise.resolve());
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      // When
      render(Page);

      // Then
      await waitFor(() => {
        expect(spy).toHaveBeenCalledWith('/#/welcome/zones');
        expect(screen.queryByTestId('create-passkey-button')).toBeNull();
        expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
          goto_url: 'https://localhost:5173/#/welcome/zones',
        });
      });
    });

    test('should not skip passkey creation if never asked', async () => {
      // Given
      vi.spyOn(notificationsMethods, 'retrieveNotifications').mockResolvedValue([]);
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      // When
      render(Page);

      // Then
      await waitFor(() => {
        expect(screen.queryByTestId('create-passkey-button')).not.toBeNull();
        expect(spyEmit).not.toHaveBeenCalledWith(
          'user_authentication_phase_completed',
          expect.anything()
        );
      });
    });

    test('should not skip passkey creation if not already asked today', async () => {
      // Given
      vi.spyOn(notificationsMethods, 'retrieveNotifications').mockResolvedValue([]);
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);
      const yesterday = new Date(Date.now() - 86400000);
      localStorage.setItem('user_last_passkey_suggestion', yesterday.toString());
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      // When
      render(Page);

      // Then
      await waitFor(() => {
        expect(screen.queryByTestId('create-passkey-button')).not.toBeNull();
        expect(spyEmit).not.toHaveBeenCalledWith(
          'user_authentication_phase_completed',
          expect.anything()
        );
      });
    });
  });

  describe('use passkey', async () => {
    test('should not display use passkey button if user has no passkey ', async () => {
      // Given
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

      vi.spyOn(AMINavigationMethods, 'AMIGoto').mockImplementation(() =>
        Promise.resolve()
      );
      vi.spyOn(passkeyMethods, 'getPasskeyStatus').mockResolvedValue({
        has_passkey: false,
      });
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      // When
      render(Page);

      // Then
      await waitFor(async () => {
        expect(screen.queryByTestId('use-passkey-button')).toBeNull();
        expect(spyEmit).not.toHaveBeenCalledWith(
          'user_authentication_phase_completed',
          expect.anything()
        );
      });
    });
    test('should display use passkey button if user has passkey ', async () => {
      // Given
      const { page } = await import('$app/state');
      const mockSearchParams = new URLSearchParams();
      window.localStorage.setItem('user_data', 'fake-user-data');
      vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
      vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

      const spy = vi
        .spyOn(AMINavigationMethods, 'AMIGoto')
        .mockImplementation(() => Promise.resolve());
      vi.spyOn(passkeyMethods, 'getPasskeyStatus').mockResolvedValue({
        has_passkey: true,
      });
      const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

      // When
      render(Page);

      // Then
      await waitFor(async () => {
        expect(screen.queryByTestId('use-passkey-button')).not.toBeNull();
        expect(spy).not.toHaveBeenCalled();
        expect(spyEmit).not.toHaveBeenCalledWith(
          'user_authentication_phase_completed',
          expect.anything()
        );
      });
    });
    describe('user clicks on use passkey button', async () => {
      test('should display passkey error toast on PasskeyError', async () => {
        // Given
        const { page } = await import('$app/state');
        const mockSearchParams = new URLSearchParams();
        window.localStorage.setItem('user_data', 'fake-user-data');
        vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
        vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

        vi.spyOn(passkeyMethods, 'getPasskeyStatus').mockResolvedValue({
          has_passkey: true,
        });
        const spyAuth = vi
          .spyOn(passkeyMethods, 'authenticateWithPasskey')
          .mockRejectedValue(new PasskeyError());

        const spy = vi
          .spyOn(AMINavigationMethods, 'AMIGoto')
          .mockImplementation(() => Promise.resolve());
        const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

        const spyToast = vi.spyOn(toastStore, 'addToast');

        // When
        render(Page);

        // Then
        await waitFor(async () => {
          const usePasskeyButton = screen.getByTestId('use-passkey-button');
          await fireEvent.click(usePasskeyButton);
          expect(spy).not.toHaveBeenCalled();
          expect(spyToast).toHaveBeenCalledWith(
            'Erreur lors de l’utilisation de votre clé d’accès',
            'error',
            3000,
            false
          );
          expect(spyAuth).toHaveBeenCalledExactlyOnceWith(true);
          expect(spyEmit).not.toHaveBeenCalledWith(
            'user_authentication_phase_completed',
            expect.anything()
          );
        });
      });
      test('should display passkey error toast on PasskeyNetworkError', async () => {
        // Given
        const { page } = await import('$app/state');
        const mockSearchParams = new URLSearchParams();
        window.localStorage.setItem('user_data', 'fake-user-data');
        vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
        vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

        vi.spyOn(passkeyMethods, 'getPasskeyStatus').mockResolvedValue({
          has_passkey: true,
        });
        const spyAuth = vi
          .spyOn(passkeyMethods, 'authenticateWithPasskey')
          .mockRejectedValue(new PasskeyNetworkError());

        const spy = vi
          .spyOn(AMINavigationMethods, 'AMIGoto')
          .mockImplementation(() => Promise.resolve());
        const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

        const spyToast = vi.spyOn(toastStore, 'addToast');

        // When
        render(Page);

        // Then
        await waitFor(async () => {
          const usePasskeyButton = screen.getByTestId('use-passkey-button');
          await fireEvent.click(usePasskeyButton);
          expect(spy).not.toHaveBeenCalled();
          expect(spyToast).toHaveBeenCalledWith(
            'Problème de connexion Internet, veuillez réessayer',
            'error',
            3000,
            false
          );
          expect(spyAuth).toHaveBeenCalledExactlyOnceWith(true);
          expect(spyEmit).not.toHaveBeenCalledWith(
            'user_authentication_phase_completed',
            expect.anything()
          );
        });
      });
      test('should display passkey error toast on PasskeyBreakingError', async () => {
        // Given
        const { page } = await import('$app/state');
        const mockSearchParams = new URLSearchParams();
        window.localStorage.setItem('user_data', 'fake-user-data');
        vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
        vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

        vi.spyOn(passkeyMethods, 'getPasskeyStatus').mockResolvedValue({
          has_passkey: true,
        });
        const spyAuth = vi
          .spyOn(passkeyMethods, 'authenticateWithPasskey')
          .mockRejectedValue(
            new PasskeyBreakingError() // should not happen in a non fi context
          );

        const spy = vi
          .spyOn(AMINavigationMethods, 'AMIGoto')
          .mockImplementation(() => Promise.resolve());
        const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

        const spyToast = vi.spyOn(toastStore, 'addToast');

        // When
        render(Page);

        // Then
        await waitFor(async () => {
          const usePasskeyButton = screen.getByTestId('use-passkey-button');
          await fireEvent.click(usePasskeyButton);
          expect(spy).not.toHaveBeenCalled();
          expect(spyToast).toHaveBeenCalledWith(
            'Erreur lors de l’utilisation de votre clé d’accès',
            'error',
            3000,
            false
          );
          expect(spyAuth).toHaveBeenCalledExactlyOnceWith(true);
          expect(spyEmit).not.toHaveBeenCalledWith(
            'user_authentication_phase_completed',
            expect.anything()
          );
        });
      });
      test('should redirect when user is authenticated', async () => {
        // Given
        const { page } = await import('$app/state');
        const mockSearchParams = new URLSearchParams();
        window.localStorage.setItem('user_data', 'fake-user-data');
        vi.spyOn(franceConnectHelpers, 'parseJwt').mockReturnValue(mockUserInfo);
        vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

        vi.spyOn(passkeyMethods, 'getPasskeyStatus').mockResolvedValue({
          has_passkey: true,
        });
        const spyAuth = vi
          .spyOn(passkeyMethods, 'authenticateWithPasskey')
          .mockResolvedValue(
            'fake-redirect-uri' // not used: in a non fi context, the endpoint returns an empty url
          );

        const spy = vi
          .spyOn(AMINavigationMethods, 'AMIGoto')
          .mockImplementation(() => Promise.resolve());
        const spyEmit = vi.spyOn(NativeBridgeMethods, 'emit').mockResolvedValue();

        // When
        render(Page);

        // Then
        await waitFor(async () => {
          const usePasskeyButton = screen.getByTestId('use-passkey-button');
          await fireEvent.click(usePasskeyButton);
          // check user store registered that the user has a passkey
          expect(userStore.getHasWorkingPasskey()).toBe(true);
          expect(spy).toHaveBeenCalledWith('/?passkey_toast=true#/welcome/zones');
          expect(spyAuth).toHaveBeenCalledExactlyOnceWith(true);
          expect(spyEmit).toHaveBeenCalledWith('user_authentication_phase_completed', {
            goto_url: 'https://localhost:5173/?passkey_toast=true#/welcome/zones',
          });
        });
      });
    });
  });
});
