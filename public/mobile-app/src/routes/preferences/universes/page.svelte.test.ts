import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, test, vi } from 'vitest';
import * as AMINavigationMethods from '$lib/ami-navigation';
import * as servicesMethods from '$lib/services';
import { Services, Universe } from '$lib/services';
import { Preferences } from '$lib/state/preferences';
import { userStore } from '$lib/state/User.svelte';
import { mockUserIdentity, mockUserInfo, waitAfterSkeleton } from '$tests/utils';
import Page from './+page.svelte';

describe('/+page.svelte', () => {
  test('user has to be connected', async () => {
    // Given
    vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(new Services());
    const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

    // When
    render(Page);

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('/#/login');
    });
  });
  test('should display skeleton', async () => {
    // Given
    await userStore.login(mockUserInfo);

    // When
    render(Page);

    // Then
    expect(document.querySelector('.skeleton')).not.toBeNull();
  });
  describe('Should display universes according to user preferences', async () => {
    test('no universe in preferences', async () => {
      // Given
      const preferences = new Preferences([], [], [], []);
      const newMockUserIdentity = JSON.parse(JSON.stringify(mockUserIdentity));
      newMockUserIdentity.preferences = preferences;
      localStorage.setItem('user_identity', JSON.stringify(newMockUserIdentity));
      await userStore.login(newMockUserIdentity);
      const services = new Services();
      vi.spyOn(services, 'universes', 'get').mockReturnValue([
        new Universe('universe-1', 'Univers 1', 'picto-1', []),
        new Universe('universe-2', 'Univers 2', 'picto-2', []),
      ]);
      const spy = vi
        .spyOn(servicesMethods, 'buildServices')
        .mockResolvedValue(services);

      // When
      render(Page);
      await waitAfterSkeleton();

      // Then
      expect(spy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('universes')).toHaveTextContent('Univers 1');
      expect(screen.getByTestId('universes')).toHaveTextContent('Univers 2');
      ['universe-1', 'universe-2'].forEach((u) => {
        const input: HTMLInputElement = screen.getByTestId(u);
        expect(input.checked).toBeFalsy();
      });
    });
    test('with universes in preferences', async () => {
      // Given
      const preferences = new Preferences([], [], [], ['universe-1', 'other']);
      const newMockUserIdentity = JSON.parse(JSON.stringify(mockUserIdentity));
      newMockUserIdentity.preferences = preferences;
      localStorage.setItem('user_identity', JSON.stringify(newMockUserIdentity));
      await userStore.login(newMockUserIdentity);
      const services = new Services();
      vi.spyOn(services, 'universes', 'get').mockReturnValue([
        new Universe('universe-1', 'Univers 1', 'picto-1', []),
        new Universe('universe-2', 'Univers 2', 'picto-2', []),
      ]);
      const spy = vi
        .spyOn(servicesMethods, 'buildServices')
        .mockResolvedValue(services);

      // When
      render(Page);
      await waitAfterSkeleton();

      // Then
      expect(spy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('universes')).toHaveTextContent('Univers 1');
      expect(screen.getByTestId('universes')).toHaveTextContent('Univers 2');
      ['universe-1', 'universe-2'].forEach((u) => {
        const input: HTMLInputElement = screen.getByTestId(u);
        if (u === 'universe-1') {
          expect(input.checked).toBeTruthy();
        } else {
          expect(input.checked).toBeFalsy();
        }
      });
    });
  });
  describe('Universe toggle', () => {
    test('should enable universe when user toggles on', async () => {
      // Given
      const preferences = new Preferences([], [], [], ['universe-1', 'other']);
      const newMockUserIdentity = JSON.parse(JSON.stringify(mockUserIdentity));
      newMockUserIdentity.preferences = preferences;
      localStorage.setItem('user_identity', JSON.stringify(newMockUserIdentity));
      await userStore.login(newMockUserIdentity);

      const spy = vi.spyOn(Preferences.prototype, 'addUniverse');
      render(Page);
      await waitAfterSkeleton();

      // When
      const input = screen.getByTestId('universe-2');
      await fireEvent.click(input);

      // Then
      expect(userStore.connected?.identity.preferences.universes).toEqual([
        'universe-1',
        'other',
        'universe-2',
      ]);
      const parsed = JSON.parse(localStorage.getItem('user_identity') || '{}');
      expect(parsed?.preferences).toEqual(userStore.connected?.identity.preferences);
      expect(spy).toHaveBeenCalledWith('universe-2');
    });
    test('should disable universe when user toggles off', async () => {
      // Given
      const preferences = new Preferences([], [], [], ['universe-1', 'other']);
      const newMockUserIdentity = JSON.parse(JSON.stringify(mockUserIdentity));
      newMockUserIdentity.preferences = preferences;
      localStorage.setItem('user_identity', JSON.stringify(newMockUserIdentity));
      await userStore.login(newMockUserIdentity);

      const spy = vi.spyOn(Preferences.prototype, 'removeUniverse');
      render(Page);
      await waitAfterSkeleton();

      // When
      const input = screen.getByTestId('universe-1');
      await fireEvent.click(input);

      // Then
      expect(userStore.connected?.identity.preferences.universes).toEqual(['other']);
      const parsed = JSON.parse(localStorage.getItem('user_identity') || '{}');
      expect(parsed?.preferences).toEqual(userStore.connected?.identity.preferences);
      expect(spy).toHaveBeenCalledWith('universe-1');
    });
  });
});
