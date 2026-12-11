import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as AMINavigationMethods from '$lib/ami-navigation';
import * as followupMethods from '$lib/followup';
import { Followup } from '$lib/followup';
import * as servicesMethods from '$lib/services';
import { Services, ServicesItem, Universe } from '$lib/services';
import { Preferences } from '$lib/state/preferences';
import { userStore } from '$lib/state/User.svelte';
import { mockUserIdentity, mockUserInfo, waitAfterSkeleton } from '$tests/utils';
import Page from './+page.svelte';

describe('/+page.svelte', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(followupMethods, 'buildFollowup').mockResolvedValue(new Followup());
  });
  afterEach(() => {
    vi.useRealTimers();
  });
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
    test('no universe', async () => {
      await userStore.login(mockUserInfo);
      const services = new Services();
      vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);

      // When
      render(Page);
      await waitAfterSkeleton();

      // Then
      expect(screen.queryByTestId('universes')).toBeNull();
      expect(screen.queryByTestId('set-universes')).toBeNull();
      expect(screen.queryByTestId('init-universes')).toBeNull();
    });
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
      vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);

      // When
      render(Page);
      await waitAfterSkeleton();

      // Then
      expect(screen.queryByTestId('universes')).toBeNull();
      expect(screen.getByTestId('set-universes')).toBeDisabled();
      expect(screen.queryByTestId('init-universes')).not.toBeNull();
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
      expect(screen.getByTestId('universes')).toHaveTextContent('Univers 1');
      expect(screen.getByTestId('set-universes')).toBeEnabled();
      expect(screen.queryByTestId('init-universes')).toBeNull();
    });
  });
  test('Should display services', async () => {
    // Given
    await userStore.login(mockUserInfo);
    const services = new Services();
    vi.spyOn(services, 'catalog', 'get').mockReturnValue([
      new ServicesItem(
        'psl',
        'OperationTranquilliteVacances',
        'catalog',
        'Opération Tranquillité Vacances',
        'Sécurisez votre logement',
        'Vous partez en vacances ? **Securisez votre logement.**',
        'http://external-url',
        'icon',
        [],
        true
      ),
    ]);
    vi.spyOn(services, 'sos', 'get').mockReturnValue([
      new ServicesItem(
        'psl',
        'OperationTranquilliteVacances',
        'sos',
        'Opération Tranquillité Vacances SOS',
        'Sécurisez votre logement',
        'Vous partez en vacances ? **Securisez votre logement.**',
        'http://external-url',
        'icon',
        [],
        true
      ),
    ]);
    vi.spyOn(services, 'steps', 'get').mockReturnValue([
      new ServicesItem(
        'psl',
        'OperationTranquilliteVacances',
        'steps',
        'Opération Tranquillité Vacances STEPS',
        'Sécurisez votre logement',
        'Vous partez en vacances ? **Securisez votre logement.**',
        'http://external-url',
        'icon',
        [],
        true
      ),
    ]);
    const spy = vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);

    // When
    render(Page);

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('services')).toHaveTextContent(
        'Opération Tranquillité Vacances'
      );
      expect(screen.getByTestId('services')).toHaveTextContent(
        'Sécurisez votre logement'
      );
      expect(screen.getByTestId('services')).not.toHaveTextContent(
        'Vous partez en vacances ? **Securisez votre logement.**'
      );
      expect(screen.getByTestId('sos')).toHaveTextContent(
        'Opération Tranquillité Vacances SOS'
      );
      expect(screen.getByTestId('steps')).toHaveTextContent(
        'Opération Tranquillité Vacances STEPS'
      );
    });
  });
  describe('click on service', () => {
    describe('no non archived items', async () => {
      test('should redirect to service link - without silent-login', async () => {
        // Given
        await userStore.login(mockUserInfo);
        const services = new Services();
        vi.spyOn(services, 'catalog', 'get').mockReturnValue([
          new ServicesItem(
            'psl',
            'OperationTranquilliteVacances',
            'catalog',
            'Opération Tranquillité Vacances',
            'Sécurisez votre logement',
            'Vous partez en vacances ? **Securisez votre logement.**',
            'http://external-url',
            'icon',
            [],
            false
          ),
        ]);
        vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
        const spyUrl = vi
          .spyOn(ServicesItem.prototype, 'getServiceUrl')
          .mockResolvedValue('http://external-url');
        vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
        const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

        render(Page);

        // When
        await waitFor(async () => {
          const link = screen.getByTestId(
            'service-catalog:psl:OperationTranquilliteVacances'
          );
          await fireEvent.click(link);
        });

        // Then
        expect(screen.queryByTestId('service-button')).not.toBeVisible();
        expect(screen.queryByTestId('followup-button')).not.toBeVisible();
        expect(spyUrl).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith('http://external-url', false);
      });
      test('should redirect to service link - with silent-login', async () => {
        // Given
        await userStore.login(mockUserInfo);
        const services = new Services();
        vi.spyOn(services, 'catalog', 'get').mockReturnValue([
          new ServicesItem(
            'psl',
            'OperationTranquilliteVacances',
            'catalog',
            'Opération Tranquillité Vacances',
            'Sécurisez votre logement',
            'Vous partez en vacances ? **Securisez votre logement.**',
            'http://external-url',
            'icon',
            [],
            true
          ),
        ]);
        vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
        const spyUrl = vi
          .spyOn(ServicesItem.prototype, 'getServiceUrl')
          .mockResolvedValue('http://external-url');
        vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
        const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

        render(Page);

        // When
        await waitFor(async () => {
          const link = screen.getByTestId(
            'service-catalog:psl:OperationTranquilliteVacances'
          );
          await fireEvent.click(link);
        });

        // Then
        expect(screen.queryByTestId('service-button')).not.toBeVisible();
        expect(screen.queryByTestId('followup-button')).not.toBeVisible();
        expect(spyUrl).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith('http://external-url', true);
      });
    });
    describe('with non archived items', () => {
      test('buttons display', async () => {
        // Given
        await userStore.login(mockUserInfo);
        const services = new Services();
        vi.spyOn(services, 'catalog', 'get').mockReturnValue([
          new ServicesItem(
            'psl',
            'OperationTranquilliteVacances',
            'catalog',
            'Opération Tranquillité Vacances',
            'Sécurisez votre logement',
            'Vous partez en vacances ? **Securisez votre logement.**',
            'http://external-url',
            'icon',
            [],
            true
          ),
        ]);
        vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
        vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(true);

        render(Page);

        // When
        await waitFor(async () => {
          const link = screen.getByTestId(
            'services-item-catalog:psl:OperationTranquilliteVacances-open-modal-button'
          );
          await fireEvent.click(link);
        });

        expect(screen.queryByTestId('service-button')).not.toBeNull();
        expect(screen.queryByTestId('followup-button')).not.toBeNull();
      });
      describe('buttons onclick', () => {
        describe('followup button', () => {
          test('should redirect to followup', async () => {
            // Given
            await userStore.login(mockUserInfo);
            const services = new Services();
            vi.spyOn(services, 'catalog', 'get').mockReturnValue([
              new ServicesItem(
                'psl',
                'OperationTranquilliteVacances',
                'catalog',
                'Opération Tranquillité Vacances',
                'Sécurisez votre logement',
                'Vous partez en vacances ? **Securisez votre logement.**',
                'http://external-url',
                'icon',
                [],
                true
              ),
            ]);
            vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
            vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(true);
            const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

            render(Page);

            await waitFor(async () => {
              const link = screen.getByTestId(
                'services-item-catalog:psl:OperationTranquilliteVacances-open-modal-button'
              );
              await fireEvent.click(link);
            });

            // When
            await waitFor(async () => {
              const followupButton = screen.getByTestId('followup-button');
              await fireEvent.click(followupButton);
            });

            // Then
            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledWith('/#/followup');
          });
        });
        describe('service button', () => {
          test('should redirect to service link - without silent-login', async () => {
            // Given
            await userStore.login(mockUserInfo);
            const services = new Services();
            vi.spyOn(services, 'catalog', 'get').mockReturnValue([
              new ServicesItem(
                'psl',
                'OperationTranquilliteVacances',
                'catalog',
                'Opération Tranquillité Vacances',
                'Sécurisez votre logement',
                'Vous partez en vacances ? **Securisez votre logement.**',
                'http://external-url',
                'icon',
                [],
                false
              ),
            ]);
            vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
            const spyUrl = vi
              .spyOn(ServicesItem.prototype, 'getServiceUrl')
              .mockResolvedValue('http://external-url');
            vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(true);
            const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

            render(Page);

            await waitFor(async () => {
              const link = screen.getByTestId(
                'services-item-catalog:psl:OperationTranquilliteVacances-open-modal-button'
              );
              await fireEvent.click(link);
            });

            // When
            await waitFor(async () => {
              const serviceButton = screen.getByTestId('service-button');
              await fireEvent.click(serviceButton);
            });

            // Then
            expect(spyUrl).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledWith('http://external-url', false);
          });
          test('should redirect to service link - with silent-login', async () => {
            // Given
            await userStore.login(mockUserInfo);
            const services = new Services();
            vi.spyOn(services, 'catalog', 'get').mockReturnValue([
              new ServicesItem(
                'psl',
                'OperationTranquilliteVacances',
                'catalog',
                'Opération Tranquillité Vacances',
                'Sécurisez votre logement',
                'Vous partez en vacances ? **Securisez votre logement.**',
                'http://external-url',
                'icon',
                [],
                true
              ),
            ]);
            vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
            const spyUrl = vi
              .spyOn(ServicesItem.prototype, 'getServiceUrl')
              .mockResolvedValue('http://external-url');
            vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(true);
            const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

            render(Page);

            await waitFor(async () => {
              const link = screen.getByTestId(
                'services-item-catalog:psl:OperationTranquilliteVacances-open-modal-button'
              );
              await fireEvent.click(link);
            });

            // When
            await waitFor(async () => {
              const serviceButton = screen.getByTestId('service-button');
              await fireEvent.click(serviceButton);
            });

            // Then
            expect(spyUrl).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledWith('http://external-url', true);
          });
        });
      });
    });
  });
  describe('click on sos', () => {
    test('should redirect to service link - without silent-login', async () => {
      // Given
      await userStore.login(mockUserInfo);
      const services = new Services();
      vi.spyOn(services, 'sos', 'get').mockReturnValue([
        new ServicesItem(
          'psl',
          'OperationTranquilliteVacances',
          'sos',
          'Opération Tranquillité Vacances',
          'Sécurisez votre logement',
          'Vous partez en vacances ? **Securisez votre logement.**',
          'http://external-url',
          'icon',
          [],
          false
        ),
      ]);
      vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
      const spyUrl = vi
        .spyOn(ServicesItem.prototype, 'getServiceUrl')
        .mockResolvedValue('http://external-url');
      vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
      const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

      render(Page);

      // When
      await waitFor(async () => {
        const link = screen.getByTestId(
          'service-sos:psl:OperationTranquilliteVacances'
        );
        await fireEvent.click(link);
      });

      // Then
      expect(screen.queryByTestId('service-button')).toBeNull();
      expect(screen.queryByTestId('followup-button')).toBeNull();
      expect(spyUrl).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('http://external-url', false);
    });
    test('should redirect to service link - with silent-login', async () => {
      // Given
      await userStore.login(mockUserInfo);
      const services = new Services();
      vi.spyOn(services, 'sos', 'get').mockReturnValue([
        new ServicesItem(
          'psl',
          'OperationTranquilliteVacances',
          'sos',
          'Opération Tranquillité Vacances',
          'Sécurisez votre logement',
          'Vous partez en vacances ? **Securisez votre logement.**',
          'http://external-url',
          'icon',
          [],
          true
        ),
      ]);
      vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
      const spyUrl = vi
        .spyOn(ServicesItem.prototype, 'getServiceUrl')
        .mockResolvedValue('http://external-url');
      vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
      const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

      render(Page);

      // When
      await waitFor(async () => {
        const link = screen.getByTestId(
          'service-sos:psl:OperationTranquilliteVacances'
        );
        await fireEvent.click(link);
      });

      // Then
      expect(screen.queryByTestId('service-button')).toBeNull();
      expect(screen.queryByTestId('followup-button')).toBeNull();
      expect(spyUrl).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('http://external-url', true);
    });
  });
  describe('click on steps', () => {
    test('should redirect to service link - without silent-login', async () => {
      // Given
      await userStore.login(mockUserInfo);
      const services = new Services();
      vi.spyOn(services, 'steps', 'get').mockReturnValue([
        new ServicesItem(
          'psl',
          'OperationTranquilliteVacances',
          'steps',
          'Opération Tranquillité Vacances',
          'Sécurisez votre logement',
          'Vous partez en vacances ? **Securisez votre logement.**',
          'http://external-url',
          'icon',
          [],
          false
        ),
      ]);
      vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
      const spyUrl = vi
        .spyOn(ServicesItem.prototype, 'getServiceUrl')
        .mockResolvedValue('http://external-url');
      vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
      const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

      render(Page);

      // When
      await waitFor(async () => {
        const link = screen.getByTestId(
          'service-steps:psl:OperationTranquilliteVacances'
        );
        await fireEvent.click(link);
      });

      // Then
      expect(screen.queryByTestId('service-button')).toBeNull();
      expect(screen.queryByTestId('followup-button')).toBeNull();
      expect(spyUrl).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('http://external-url', false);
    });
    test('should redirect to service link - with silent-login', async () => {
      // Given
      await userStore.login(mockUserInfo);
      const services = new Services();
      vi.spyOn(services, 'steps', 'get').mockReturnValue([
        new ServicesItem(
          'psl',
          'OperationTranquilliteVacances',
          'steps',
          'Opération Tranquillité Vacances',
          'Sécurisez votre logement',
          'Vous partez en vacances ? **Securisez votre logement.**',
          'http://external-url',
          'icon',
          [],
          true
        ),
      ]);
      vi.spyOn(servicesMethods, 'buildServices').mockResolvedValue(services);
      const spyUrl = vi
        .spyOn(ServicesItem.prototype, 'getServiceUrl')
        .mockResolvedValue('http://external-url');
      vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
      const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

      render(Page);

      // When
      await waitFor(async () => {
        const link = screen.getByTestId(
          'service-steps:psl:OperationTranquilliteVacances'
        );
        await fireEvent.click(link);
      });

      // Then
      expect(screen.queryByTestId('service-button')).toBeNull();
      expect(screen.queryByTestId('followup-button')).toBeNull();
      expect(spyUrl).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('http://external-url', true);
    });
  });
});
