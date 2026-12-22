import { describe, expect, test, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import * as AMINavigationMethods from '$lib/ami-navigation';
import { userStore } from '$lib/state/User.svelte';
import { mockUserInfo } from '$tests/utils';
import Page from './+page.svelte';

describe('/+page.svelte', () => {
  test('should navigate to login page when user is not already logged in', async () => {
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());
    render(Page);
    expect(spy).toHaveBeenCalledWith('/#/login');
  });

  test('should render a notice with current identity', async () => {
    // Given
    await userStore.login(mockUserInfo);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(mockUserInfo), { status: 200 })
    );

    // When
    render(Page);

    // Then
    await waitFor(() => {
      expect(screen.queryByTestId('banner-relogin')).toBeInTheDocument();
      expect(
        screen.queryByText(/Vous devez vous connecter en tant que Angela/)
      ).toBeInTheDocument();
    });
  });

  test('should render FranceConnect button', async () => {
    // Given
    await userStore.login(mockUserInfo);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(mockUserInfo), { status: 200 })
    );

    // When
    render(Page);

    // Then
    await waitFor(() => {
      const franceConnectButton = screen.getByRole('button', {
        name: 'S’identifier avec FranceConnect',
      });
      expect(franceConnectButton).toHaveTextContent('S’identifier avec FranceConnect');
    });
  });

  test('should display network-error page on FranceConnect login button when back is down', async () => {
    // Given
    await userStore.login(mockUserInfo);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error());
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());

    render(Page);
    await waitFor(() => {
      const franceConnectLoginButton = screen.getByRole('button', {
        name: 'S’identifier avec FranceConnect',
      });

      // When
      franceConnectLoginButton.click();

      // Then
      expect(spy).toHaveBeenCalledWith('/#/network-error');
    });
  });

  test('should call authorize endpoint when click on FranceConnect login button', async () => {
    // Given
    await userStore.login(mockUserInfo);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }));
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());

    render(Page);
    await waitFor(() => {
      const franceConnectLoginButton = screen.getByRole('button', {
        name: 'S’identifier avec FranceConnect',
      });

      // When
      franceConnectLoginButton.click();

      // Then
      expect(spy).toHaveBeenCalledWith('/relogin-france-connect');
    });
  });

  test('should call authorize endpoint with data-mode when click on FranceConnect login button and data-mode in searchParams and pending_vehicles_registration_numbers in localStorage', async () => {
    // Given
    await userStore.login(mockUserInfo);
    const { page } = await import('$app/state');
    const mockSearchParams = new URLSearchParams('data-mode=vehicles');
    vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

    localStorage.setItem(
      'pending_vehicles_registration_numbers',
      'FC-123-AB,TM-001-YB'
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }));
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());

    render(Page);
    await waitFor(() => {
      const franceConnectLoginButton = screen.getByRole('button', {
        name: 'S’identifier avec FranceConnect',
      });

      // When
      franceConnectLoginButton.click();

      // Then
      expect(spy).toHaveBeenCalledWith(
        '/relogin-france-connect?data-mode=vehicles&data-fc-endpoint=FC-123-AB,TM-001-YB'
      );
    });
  });

  test('should not call authorize endpoint with data-mode when click on FranceConnect login button and data-mode in searchParams and no pending_vehicles_registration_numbers in localStorage', async () => {
    // Given
    await userStore.login(mockUserInfo);
    const { page } = await import('$app/state');
    const mockSearchParams = new URLSearchParams('data-mode=vehicles');
    vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

    localStorage.removeItem('pending_vehicles_registration_numbers');

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }));
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());

    render(Page);
    await waitFor(() => {
      const franceConnectLoginButton = screen.getByRole('button', {
        name: 'S’identifier avec FranceConnect',
      });

      // When
      franceConnectLoginButton.click();

      // Then
      expect(spy).toHaveBeenCalledWith('/relogin-france-connect?data-mode=vehicles');
    });
  });

  test('should not display any error message if the user aborted the connection', async () => {
    // Given
    await userStore.login(mockUserInfo);
    const { page } = await import('$app/state');
    const mockSearchParams = new URLSearchParams(
      'error=access_denied&error_description=User auth aborted'
    );
    vi.spyOn(page.url, 'searchParams', 'get').mockReturnValue(mockSearchParams);

    render(Page);

    // Then
    const errorMessage = await screen.queryByText('access_denied');
    expect(errorMessage).toBeNull();
    const errorDescription = await screen.queryByText('User auth aborted');
    expect(errorDescription).toBeNull();
  });

  test('should go to contact page on help link', async () => {
    // Given
    const spy = vi
      .spyOn(AMINavigationMethods, 'AMIGoto')
      .mockImplementation(() => Promise.resolve());

    // When
    render(Page);
    const connectionHelpButton = screen.getByTestId('connection-help-button');
    await fireEvent.click(connectionHelpButton);

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('/#/contact');
    });
  });
});
