import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, test, vi } from 'vitest';
import * as envModule from '$env/static/public';
import * as AMINavigationMethods from '$lib/ami-navigation';
import * as nativeInfosMethods from '$lib/bridges/nativeInfos';
import { userStore } from '$lib/state/User.svelte';
import { expectBackButtonPresent, mockUserInfo } from '$tests/utils';
import Page from './+page.svelte';

vi.mock('$env/static/public', async (importOriginal) => {
  const original = (await importOriginal()) as Record<string, unknown>;
  return Promise.resolve({
    ...original,
  });
});

describe('/+page.svelte', () => {
  test('user do not have to be connected', async () => {
    // Given
    const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

    // When
    render(Page);

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(0);
    });
  });

  test('should import NavWithBackButton component', async () => {
    // When
    render(Page);
    const backButton = screen.getByTestId('back-button');

    // Then
    expect(backButton).toBeInTheDocument();
    expect(screen.getByText('Nous contacter')).toBeInTheDocument();
  });

  test('should render a Back button', async () => {
    // When
    render(Page);

    // Then
    expectBackButtonPresent(screen);
  });

  test('should display FAQ link', async () => {
    // Given
    const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();
    vi.mocked(envModule).PUBLIC_FAQ_URL = 'https://www.example.org/faq';

    // When
    render(Page);

    // Then
    const faqButton = screen.getByTestId('go-to-faq-button');
    await fireEvent.click(faqButton);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('https://www.example.org/faq');
    });
  });

  test('back button should go to login page if user is not connected (and there is no history)', async () => {
    // Given
    const spy = vi.spyOn(AMINavigationMethods, 'AMIBack').mockResolvedValue();

    // When
    render(Page);

    // Then
    const backButton = screen.getByTestId('back-button');
    await fireEvent.click(backButton);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('/#/login', undefined);
    });
  });

  test('back button should go to help center if user is connected (and there is no history)', async () => {
    // Given
    const spy = vi.spyOn(AMINavigationMethods, 'AMIBack').mockResolvedValue();
    await userStore.login(mockUserInfo);

    // When
    render(Page);

    // Then
    const backButton = screen.getByTestId('back-button');
    await fireEvent.click(backButton);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('/#/help-center', undefined);
    });
  });

  test('should display contact links', async () => {
    // Given
    vi.stubGlobal('location', {
      href: 'fake-link',
      hash: '',
      origin: 'http://localhost',
    });
    vi.mocked(envModule).PUBLIC_CONTACT_EMAIL = 'test@example.org';
    vi.mocked(envModule).PUBLIC_CONTACT_EMAIL_BODY = '-- \nLigne1\n{fc_hash}';

    // When
    render(Page);

    // Then
    const contactUsButton = screen.getByTestId('contact-us-button');
    await fireEvent.click(contactUsButton);
    await waitFor(() => {
      expect(window.location.href).toContain('mailto:test@example.org?body=');
    });
  });

  test('should display debug infos', async () => {
    userStore.connected = null;
    vi.spyOn(nativeInfosMethods, 'getPlatform').mockReturnValue('android');
    vi.spyOn(nativeInfosMethods, 'getVersion').mockReturnValue('0.5');

    // When
    render(Page);

    // Then
    expect(screen.queryByTestId('debug-infos')).toHaveTextContent(
      'version : android 0.5 · ##hash## - <non connecté>'
    );
  });

  test('should display short fc hash in debug infos', async () => {
    await userStore.login(mockUserInfo);
    window.localStorage.setItem('user_fc_hash', 'fake-user-fc-hash');
    vi.spyOn(nativeInfosMethods, 'getPlatform').mockReturnValue('android');
    vi.spyOn(nativeInfosMethods, 'getVersion').mockReturnValue('0.5');

    // When
    render(Page);

    // Then
    expect(screen.queryByTestId('debug-infos')).toHaveTextContent(
      'version : android 0.5 · ##hash## - fake-use'
    );
  });
});
