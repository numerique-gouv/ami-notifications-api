import { render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as envModule from '$env/static/public';
import * as AMINavigationMethods from '$lib/ami-navigation';
import { userStore } from '$lib/state/User.svelte';
import { expectBackButtonPresent, mockUserInfo } from '$tests/utils';
import Page from './+page.svelte';

describe('/+page.svelte', () => {
  beforeEach(async () => {
    vi.mock('$env/static/public', async (importOriginal) => {
      const original = (await importOriginal()) as Record<string, unknown>;
      return Promise.resolve({
        ...original,
        PUBLIC_FEATURE_FLAG_UNIVERSES_ENABLED: 'true',
      });
    });
    vi.mocked(envModule).PUBLIC_FEATURE_FLAG_UNIVERSES_ENABLED = 'true';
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

  test('should import NavWithBackButton component', async () => {
    // When
    render(Page);
    const backButton = screen.getByTestId('back-button');

    // Then
    expect(backButton).toBeInTheDocument();
    expect(screen.getByText('Préférences')).toBeInTheDocument();
  });

  test('should render a Back button', async () => {
    // When
    render(Page);

    // Then
    expectBackButtonPresent(screen);
  });

  describe('universes', async () => {
    test('should display universes entry as feature flag is enabled', async () => {
      // Given
      await userStore.login(mockUserInfo);

      // When
      render(Page);

      // Then
      expect(screen.queryByTestId('sidemenu-button-universes')).not.toBeNull();
    });
    test('should not display universes entry as feature flag is disabled', async () => {
      // Given
      vi.mocked(envModule).PUBLIC_FEATURE_FLAG_UNIVERSES_ENABLED = 'false';
      await userStore.login(mockUserInfo);

      // When
      render(Page);

      // Then
      expect(screen.queryByTestId('sidemenu-button-universes')).toBeNull();
    });
  });
});
