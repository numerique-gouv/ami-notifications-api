import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import * as AMINavigationMethods from '$lib/ami-navigation';
import * as followupMethods from '$lib/followup';
import { Followup } from '$lib/followup';
import * as servicesMethods from '$lib/services';
import { ServicesItem as Item, Organism, Services, Universe } from '$lib/services';
import { userStore } from '$lib/state/User.svelte';
import { mockUserInfo } from '$tests/utils';
import Page from './+page.svelte';

describe('/+page.svelte', () => {
  beforeEach(async () => {
    vi.spyOn(followupMethods, 'buildFollowupFromLocalStorage').mockResolvedValue(
      new Followup()
    );
  });
  test('user has to be connected', async () => {
    // Given
    vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
      new Services()
    );
    const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

    // When
    render(Page, {
      props: { params: { universe_id: 'foo' } },
    });

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('/#/login');
    });
  });
  test('redirect to services if universe is not found', async () => {
    // Given
    await userStore.login(mockUserInfo);
    vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
      new Services()
    );
    const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();
    const spyFind = vi
      .spyOn(Services.prototype, 'findUniverse')
      .mockReturnValueOnce(null);

    // When
    render(Page, {
      props: { params: { universe_id: 'foo' } },
    });

    // Then
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('/#/services');
      expect(spyFind).toHaveBeenCalledTimes(1);
      expect(spyFind).toHaveBeenCalledWith('foo');
    });
  });
  describe('should list organisms & services', () => {
    test('universe is empty', async () => {
      // Given
      await userStore.login(mockUserInfo);
      const services = new Services();
      vi.spyOn(services, 'findUniverse').mockReturnValue(
        new Universe('foo', 'Foo', 'picto-1', [])
      );
      vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
        services
      );

      // When
      render(Page, {
        props: { params: { universe_id: 'foo' } },
      });

      // Then
      await waitFor(() => {
        expect(screen.queryByText('Mes organismes')).not.toBeInTheDocument();
        expect(screen.queryByTestId('organisms')).not.toBeInTheDocument();
        expect(screen.queryByText('Comment faire si ... ?')).not.toBeInTheDocument();
        expect(screen.queryByTestId('steps')).not.toBeInTheDocument();
        expect(screen.queryByText('Démarches et outils')).not.toBeInTheDocument();
        expect(screen.queryByTestId('catalog')).not.toBeInTheDocument();
      });
    });
    test('universe is not empty', async () => {
      // Given
      await userStore.login(mockUserInfo);
      const services = new Services();
      vi.spyOn(services, 'findUniverse').mockReturnValue(
        new Universe('foo', 'Foo', 'picto-1', [
          new Organism('organisme 1', 'organism-url-1'),
          new Organism('organisme 2', 'organism-url-2'),
        ])
      );
      vi.spyOn(services, 'getCatalogForUniverse').mockReturnValue([
        new Item(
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
      vi.spyOn(services, 'getStepsForUniverse').mockReturnValue([
        new Item(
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
      vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
        services
      );

      // When
      render(Page, {
        props: { params: { universe_id: 'foo' } },
      });

      // Then
      await waitFor(() => {
        expect(screen.queryByText('Mes organismes')).toBeInTheDocument();
        expect(screen.queryByTestId('organisms')).toBeInTheDocument();
        expect(screen.queryByTestId('organisms')).toHaveTextContent(
          'organisme 1 organisme 2'
        );
        expect(screen.queryByText('Comment faire si ... ?')).toBeInTheDocument();
        expect(screen.queryByTestId('steps')).toBeInTheDocument();
        expect(screen.queryByTestId('steps')).toHaveTextContent(
          'Opération Tranquillité Vacances STEPS'
        );
        expect(screen.queryByText('Démarches et outils')).toBeInTheDocument();
        expect(screen.queryByTestId('catalog')).toBeInTheDocument();
        expect(screen.queryByTestId('catalog')).toHaveTextContent(
          'Opération Tranquillité Vacances Sécurisez votre logement Que voulez-vous faire ? Vous avez commencé ou réalisé une ou plusieurs Opération Tranquillité Vacances Voir les démarches en cours Faire une nouvelle démarche'
        );
      });
    });
  });
  describe('click on service', () => {
    describe('no non archived items', async () => {
      test('should redirect to service link - without silent-login', async () => {
        // Given
        await userStore.login(mockUserInfo);
        const services = new Services();
        vi.spyOn(services, 'findUniverse').mockReturnValue(
          new Universe('foo', 'Foo', 'picto-1', [])
        );
        vi.spyOn(services, 'getCatalogForUniverse').mockReturnValue([
          new Item(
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
        vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
          services
        );
        const spyUrl = vi
          .spyOn(Item.prototype, 'getServiceUrl')
          .mockResolvedValue('http://external-url');
        vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
        const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

        render(Page, {
          props: { params: { universe_id: 'foo' } },
        });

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
        vi.spyOn(services, 'findUniverse').mockReturnValue(
          new Universe('foo', 'Foo', 'picto-1', [])
        );
        vi.spyOn(services, 'getCatalogForUniverse').mockReturnValue([
          new Item(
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
        vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
          services
        );
        const spyUrl = vi
          .spyOn(Item.prototype, 'getServiceUrl')
          .mockResolvedValue('http://external-url');
        vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
        const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

        render(Page, {
          props: { params: { universe_id: 'foo' } },
        });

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
        vi.spyOn(services, 'findUniverse').mockReturnValue(
          new Universe('foo', 'Foo', 'picto-1', [])
        );
        vi.spyOn(services, 'getCatalogForUniverse').mockReturnValue([
          new Item(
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
        vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
          services
        );
        vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(true);

        render(Page, {
          props: { params: { universe_id: 'foo' } },
        });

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
            vi.spyOn(services, 'findUniverse').mockReturnValue(
              new Universe('foo', 'Foo', 'picto-1', [])
            );
            vi.spyOn(services, 'getCatalogForUniverse').mockReturnValue([
              new Item(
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
            vi.spyOn(
              servicesMethods,
              'buildServicesFromLocalStorage'
            ).mockResolvedValue(services);
            vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(true);
            const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

            render(Page, {
              props: { params: { universe_id: 'foo' } },
            });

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
            vi.spyOn(services, 'findUniverse').mockReturnValue(
              new Universe('foo', 'Foo', 'picto-1', [])
            );
            vi.spyOn(services, 'getCatalogForUniverse').mockReturnValue([
              new Item(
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
            vi.spyOn(
              servicesMethods,
              'buildServicesFromLocalStorage'
            ).mockResolvedValue(services);
            const spyUrl = vi
              .spyOn(Item.prototype, 'getServiceUrl')
              .mockResolvedValue('http://external-url');
            vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(true);
            const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

            render(Page, {
              props: { params: { universe_id: 'foo' } },
            });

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
            vi.spyOn(services, 'findUniverse').mockReturnValue(
              new Universe('foo', 'Foo', 'picto-1', [])
            );
            vi.spyOn(services, 'getCatalogForUniverse').mockReturnValue([
              new Item(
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
            vi.spyOn(
              servicesMethods,
              'buildServicesFromLocalStorage'
            ).mockResolvedValue(services);
            const spyUrl = vi
              .spyOn(Item.prototype, 'getServiceUrl')
              .mockResolvedValue('http://external-url');
            vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(true);
            const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

            render(Page, {
              props: { params: { universe_id: 'foo' } },
            });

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
  describe('click on steps', () => {
    test('should redirect to service link - without silent-login', async () => {
      // Given
      await userStore.login(mockUserInfo);
      const services = new Services();
      vi.spyOn(services, 'findUniverse').mockReturnValue(
        new Universe('foo', 'Foo', 'picto-1', [])
      );
      vi.spyOn(services, 'getStepsForUniverse').mockReturnValue([
        new Item(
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
      vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
        services
      );
      const spyUrl = vi
        .spyOn(Item.prototype, 'getServiceUrl')
        .mockResolvedValue('http://external-url');
      vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
      const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

      render(Page, {
        props: { params: { universe_id: 'foo' } },
      });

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
      vi.spyOn(services, 'findUniverse').mockReturnValue(
        new Universe('foo', 'Foo', 'picto-1', [])
      );
      vi.spyOn(services, 'getStepsForUniverse').mockReturnValue([
        new Item(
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
      vi.spyOn(servicesMethods, 'buildServicesFromLocalStorage').mockResolvedValue(
        services
      );
      const spyUrl = vi
        .spyOn(Item.prototype, 'getServiceUrl')
        .mockResolvedValue('http://external-url');
      vi.spyOn(Followup.prototype, 'hasNonArchivedItems').mockReturnValue(false);
      const spy = vi.spyOn(AMINavigationMethods, 'AMIGoto').mockResolvedValue();

      render(Page, {
        props: { params: { universe_id: 'foo' } },
      });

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
