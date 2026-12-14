import { describe, expect, test, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import MiniSearch from 'minisearch';
import * as apiServicesMethods from '$lib/api-services';
import * as nativeInfosMethods from '$lib/bridges/nativeInfos';
import {
  buildServices,
  buildServicesFromLocalStorage,
  Organism,
  Services,
  ServicesItem,
  Universe,
} from '$lib/services';
import { userStore } from '$lib/state/User.svelte';
import { mockAddress, mockUserInfo } from '$tests/utils';

describe('/services.ts', () => {
  describe('ServicesItem', () => {
    describe('id', () => {
      test('should return an id from kind, partner_id and item_type', async () => {
        // Given
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url',
          'icon',
          [],
          false
        );

        // When
        const id = item.id;

        // Then
        expect(id).equal('catalog:partner:type');
      });
    });
    describe('formatDescription', () => {
      test('should replace {date} by parameter', async () => {
        // Given
        const item1 = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url',
          'icon',
          [],
          false
        );
        const item2 = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description {date}',
          'external-url',
          'icon',
          [],
          false
        );

        // When
        const description1 = item1.formatDescription('date1');
        const description2 = item2.formatDescription('date2');

        // Then
        expect(description1).equal('description');
        expect(description2).equal('description date2');
      });
    });
    describe('getServiceUrl', () => {
      test('should replace {fc_hash}', async () => {
        // Given
        window.localStorage.setItem('user_fc_hash', 'fake-user-fc-hash');
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url?id_hash_fc={fc_hash}',
          'icon',
          [],
          false
        );

        // When
        const url = await item.getServiceUrl();

        // Then
        expect(url).equal('external-url?id_hash_fc=fake-user-fc-hash');
      });
      test('should replace {fc_hash} - fc_hash is empty', async () => {
        // Given
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url?id_hash_fc={fc_hash}',
          'icon',
          [],
          false
        );

        // When
        const url = await item.getServiceUrl();

        // Then
        expect(url).equal('external-url?id_hash_fc=');
      });
      test('should replace {app_version_id}', async () => {
        // Given
        vi.spyOn(nativeInfosMethods, 'getVersion').mockReturnValue(
          'fake-app-version-id'
        );
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url?id_version={app_version_id}',
          'icon',
          [],
          false
        );

        // When
        const url = await item.getServiceUrl();

        // Then
        expect(url).equal('external-url?id_version=fake-app-version-id');
      });
      test('should replace {app_version_id} - app_version_id is empty', async () => {
        // Given
        vi.spyOn(nativeInfosMethods, 'getVersion').mockReturnValue('');
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url?id_version={app_version_id}',
          'icon',
          [],
          false
        );

        // When
        const url = await item.getServiceUrl();

        // Then
        expect(url).equal('external-url?id_version=');
      });
      test('should replace {back_param_otv_jwt_token}', async () => {
        // Given
        await userStore.login(mockUserInfo);
        userStore.connected?.setPreferredUsername('Dupont');
        userStore.connected?.setAddress(mockAddress);
        const spy = vi
          .spyOn(apiServicesMethods, 'getServicesItemParameters')
          .mockResolvedValue({
            otv_jwt_token: 'fake.jwt.token',
          });
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url?caller={back_param_otv_jwt_token}',
          'icon',
          [],
          false
        );

        // When
        const url = await item.getServiceUrl();

        // Then
        expect(url).equal('external-url?caller=fake.jwt.token');
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith([
          {
            parameter: 'otv_jwt_token',
            values: {
              address_city: 'Paris',
              address_name: 'Avenue de Ségur',
              address_postcode: '75007',
              address_citycode: '75107',
              email: 'some@email.com',
              preferred_username: 'Dupont',
            },
          },
        ]);
      });
      test('should replace {back_param_otv_jwt_token} - otv_jwt_token is empty', async () => {
        // Given
        await userStore.login(mockUserInfo);
        const spy = vi
          .spyOn(apiServicesMethods, 'getServicesItemParameters')
          .mockResolvedValue({
            otv_jwt_token: '',
          });
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url?caller={back_param_otv_jwt_token}',
          'icon',
          [],
          false
        );

        // When
        const url = await item.getServiceUrl();

        // Then
        expect(url).equal('external-url?caller=');
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith([
          {
            parameter: 'otv_jwt_token',
            values: {
              address_city: '',
              address_name: '',
              address_postcode: '',
              address_citycode: '',
              email: 'some@email.com',
              preferred_username: '',
            },
          },
        ]);
      });
      test('should replace {back_param_otv_jwt_token} - no result', async () => {
        // Given
        await userStore.login(mockUserInfo);
        const spy = vi
          .spyOn(apiServicesMethods, 'getServicesItemParameters')
          .mockResolvedValue({});
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url?caller={back_param_otv_jwt_token}',
          'icon',
          [],
          false
        );

        // When
        const url = await item.getServiceUrl();

        // Then
        expect(url).equal('external-url?caller=');
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith([
          {
            parameter: 'otv_jwt_token',
            values: {
              address_city: '',
              address_name: '',
              address_postcode: '',
              address_citycode: '',
              email: 'some@email.com',
              preferred_username: '',
            },
          },
        ]);
      });
      test('should replace {back_param_otv_jwt_token} - user is not connected', async () => {
        // Given
        userStore.connected = null;
        const spy = vi
          .spyOn(apiServicesMethods, 'getServicesItemParameters')
          .mockResolvedValue({});
        const item = new ServicesItem(
          'partner',
          'type',
          'catalog',
          'title',
          'short description',
          'description',
          'external-url?caller={back_param_otv_jwt_token}',
          'icon',
          [],
          false
        );

        // When
        const url = await item.getServiceUrl();

        // Then
        expect(url).equal('external-url?caller=');
        expect(spy).toHaveBeenCalledTimes(0);
      });
    });
  });
  describe('Services', () => {
    describe('constructor', () => {
      test('should order items', async () => {
        // Given
        const servicesItem1 = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'catalog',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const servicesItem2 = {
          partner_id: 'dinum-dn',
          item_type: 'JeDéménage',
          kind: 'catalog',
          title: 'Je déménage',
          service_name: 'Indiquez votre nouvelle adresse',
          description: 'Vous déménagez ? **Indiquez votre nouvelle adresse.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const servicesItem3 = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'sos',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const servicesItem4 = {
          partner_id: 'dinum-dn',
          item_type: 'JeDéménage',
          kind: 'sos',
          title: 'Je déménage',
          service_name: 'Indiquez votre nouvelle adresse',
          description: 'Vous déménagez ? **Indiquez votre nouvelle adresse.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const servicesItem5 = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'steps',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const servicesItem6 = {
          partner_id: 'dinum-dn',
          item_type: 'JeDéménage',
          kind: 'steps',
          title: 'Je déménage',
          service_name: 'Indiquez votre nouvelle adresse',
          description: 'Vous déménagez ? **Indiquez votre nouvelle adresse.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };

        // When
        const services = new Services({
          items: [
            servicesItem1,
            servicesItem2,
            servicesItem3,
            servicesItem4,
            servicesItem5,
            servicesItem6,
          ],
          universes: [],
        });

        // Then
        expect(services.catalog.length).equal(2);
        expect(
          services.catalog[0].equals(
            new ServicesItem(
              'dinum-dn',
              'JeDéménage',
              'catalog',
              'Je déménage',
              'Indiquez votre nouvelle adresse',
              'Vous déménagez ? **Indiquez votre nouvelle adresse.**',
              'http://external-url',
              'icon',
              [],
              false
            )
          )
        ).toBe(true);
        expect(
          services.catalog[1].equals(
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
            )
          )
        ).toBe(true);
        expect(services.sos.length).equal(2);
        expect(
          services.sos[0].equals(
            new ServicesItem(
              'dinum-dn',
              'JeDéménage',
              'sos',
              'Je déménage',
              'Indiquez votre nouvelle adresse',
              'Vous déménagez ? **Indiquez votre nouvelle adresse.**',
              'http://external-url',
              'icon',
              [],
              false
            )
          )
        ).toBe(true);
        expect(
          services.sos[1].equals(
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
            )
          )
        ).toBe(true);
        expect(services.steps.length).equal(2);
        expect(
          services.steps[0].equals(
            new ServicesItem(
              'dinum-dn',
              'JeDéménage',
              'steps',
              'Je déménage',
              'Indiquez votre nouvelle adresse',
              'Vous déménagez ? **Indiquez votre nouvelle adresse.**',
              'http://external-url',
              'icon',
              [],
              false
            )
          )
        ).toBe(true);
        expect(
          services.steps[1].equals(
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
            )
          )
        ).toBe(true);
      });
      test('should order universes', async () => {
        // Given
        const universe1 = {
          id: 'id1',
          title: 'Univers 1',
          pictogram: 'picto-1',
          organisms: [],
        };
        const universe2 = {
          id: 'id2',
          title: 'Univers 2',
          pictogram: 'picto-2',
          organisms: [],
        };
        const universe3 = {
          id: 'id3',
          title: 'Univers 3',
          pictogram: 'picto-3',
          organisms: [
            {
              title: 'Organisme 1',
              url: 'url-1',
            },
            {
              title: 'Organisme 2',
              url: 'url-2',
            },
          ],
        };

        // When
        const services = new Services({
          items: [],
          universes: [universe1, universe3, universe2],
        });

        // Then
        expect(services.universes.length).equal(3);
        expect(
          services.universes[0].equals(new Universe('id1', 'Univers 1', 'picto-1', []))
        ).toBe(true);
        expect(
          services.universes[1].equals(new Universe('id2', 'Univers 2', 'picto-2', []))
        ).toBe(true);
        expect(
          services.universes[2].equals(
            new Universe('id3', 'Univers 3', 'picto-3', [
              new Organism('Organisme 1', 'url-1'),
              new Organism('Organisme 2', 'url-2'),
            ])
          )
        ).toBe(true);
      });
    });
    describe('minisearch', () => {
      test('should populate cache', async () => {
        // Given
        const servicesItem = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'catalog',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const addAll = vi.spyOn(MiniSearch.prototype, 'addAll');

        // When
        const services = new Services({
          items: [servicesItem],
          universes: [],
        });
        const result = services.search('Opération');

        // Then
        expect(addAll).toHaveBeenCalled();
        expect(localStorage.getItem('services_minisearch')).not.toBeNull();
        expect(result?.terms).toEqual('Opération');
        expect(result?.services.length).equals(1);
        expect(
          result?.services[0].equals(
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
            )
          )
        ).toBe(true);
      });
      test('should log error on indexation failure', async () => {
        // Given
        const spy = vi.spyOn(MiniSearch.prototype, 'addAll').mockImplementation(() => {
          throw new Error();
        });
        const servicesItem = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'catalog',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };

        // When
        new Services({
          items: [servicesItem],
          universes: [],
        }); // no error
        spy.mockRestore();
      });
      test('should load minisearch from cache', async () => {
        // Given
        const servicesItem = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'catalog',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        new Services({
          items: [servicesItem],
          universes: [],
        }); // populate cache
        const addAll = vi.spyOn(MiniSearch.prototype, 'addAll');

        // When
        const services = new Services({
          items: [servicesItem],
          universes: [],
        });
        const result = services.search('Opération');

        // Then
        expect(addAll).not.toHaveBeenCalled();
        expect(localStorage.getItem('services_minisearch')).not.toBeNull();
        expect(result?.terms).toEqual('Opération');
        expect(result?.services.length).equals(1);
        expect(
          result?.services[0].equals(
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
            )
          )
        ).toBe(true);
      });
      test('should not load minisearch from cache if cache is corrupted', async () => {
        // Given
        localStorage.setItem('services_minisearch', 'invalid');
        const servicesItem = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'catalog',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const addAll = vi.spyOn(MiniSearch.prototype, 'addAll');

        // When
        const services = new Services({
          items: [servicesItem],
          universes: [],
        });
        const result = services.search('Opération');

        // Then
        expect(addAll).toHaveBeenCalled();
        expect(localStorage.getItem('services_minisearch')).not.toBeNull();
        expect(result?.terms).toEqual('Opération');
        expect(result?.services.length).equals(1);
        expect(
          result?.services[0].equals(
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
            )
          )
        ).toBe(true);
      });
    });
    describe('find', () => {
      test('should return only one matching service', async () => {
        // Given
        const servicesItem1 = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'catalog',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const servicesItem2 = {
          partner_id: 'dinum-dn',
          item_type: 'JeDéménage',
          kind: 'catalog',
          title: 'Je déménage',
          service_name: 'Indiquez votre nouvelle adresse',
          description: 'Vous déménagez ? **Indiquez votre nouvelle adresse.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const servicesItem3 = {
          partner_id: 'dinum-dn',
          item_type: 'JeDéménage',
          kind: 'catalog',
          title: 'Je déménage',
          service_name: 'Indiquez votre nouvelle adresse',
          description: 'Vous déménagez ? **Indiquez votre nouvelle adresse.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const servicesItem4 = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'sos',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const servicesItem5 = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'sos',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const servicesItem6 = {
          partner_id: 'psl',
          item_type: 'OperationTranquilliteVacances',
          kind: 'steps',
          title: 'Opération Tranquillité Vacances',
          service_name: 'Sécurisez votre logement',
          description: 'Vous partez en vacances ? **Securisez votre logement.**',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: true,
        };
        const services = new Services({
          items: [
            servicesItem1,
            servicesItem2,
            servicesItem3,
            servicesItem4,
            servicesItem5,
            servicesItem6,
          ],
          universes: [],
        });

        // When
        const find1 = services.find('catalog', 'psl', 'OperationTranquilliteVacances');
        const find2 = services.find('catalog', 'dinum-dn', 'JeDéménage');
        const find3 = services.find('catalog', 'unknown', 'unknown');
        const find4 = services.find('unknown', 'psl', 'OperationTranquilliteVacances');
        const find5 = services.find('sos', 'psl', 'OperationTranquilliteVacances');
        const find6 = services.find('steps', 'psl', 'OperationTranquilliteVacances');

        // Then
        expect(find1).not.toBeNull();
        expect(
          find1?.equals(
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
            )
          )
        ).toBe(true);
        expect(find2).toBeNull();
        expect(find3).toBeNull();
        expect(find4).toBeNull();
        expect(find5).toBeNull();
        expect(find6).not.toBeNull();
        expect(
          find6?.equals(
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
            )
          )
        ).toBe(true);
      });
    });
    describe('findUniverse', () => {
      test('should return only one matching universe', async () => {
        // Given
        const universe1 = {
          id: 'id1',
          title: 'Univers 1',
          pictogram: 'picto-1',
          organisms: [],
        };
        const universe2 = {
          id: 'id2',
          title: 'Univers 2',
          pictogram: 'picto-2',
          organisms: [],
        };
        const universe3 = {
          id: 'id2',
          title: 'Univers 3',
          pictogram: 'picto-3',
          organisms: [],
        };
        const services = new Services({
          items: [],
          universes: [universe1, universe2, universe3],
        });

        // When
        const find1 = services.findUniverse('id1');
        const find2 = services.findUniverse('id2');
        const find3 = services.findUniverse('unknown');

        // Then
        expect(find1).not.toBeNull();
        expect(find1?.equals(new Universe('id1', 'Univers 1', 'picto-1', []))).toBe(
          true
        );
        expect(find2).toBeNull();
        expect(find3).toBeNull();
      });
    });
    describe('getCatalogForUniverse', () => {
      test('should get catalog of the universe', async () => {
        // Given
        const universe1 = {
          id: 'universe-1',
          title: 'Univers 1',
          pictogram: 'picto-1',
          organisms: [],
        };
        const universe2 = {
          id: 'universe-2',
          title: 'Univers 2',
          pictogram: 'picto-2',
          organisms: [],
        };
        const universe3 = {
          id: 'universe-3',
          title: 'Univers 3',
          pictogram: 'picto-3',
          organisms: [],
        };
        const universe4 = {
          id: 'universe-4',
          title: 'Univers 4',
          pictogram: 'picto-4',
          organisms: [],
        };
        const servicesItem1 = {
          partner_id: 'psl',
          item_type: 'Service1',
          kind: 'catalog',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-2'],
          with_silent_login: true,
        };
        const servicesItem2 = {
          partner_id: 'dinum-dn',
          item_type: 'Service2',
          kind: 'catalog',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-3'],
          with_silent_login: false,
        };
        const servicesItem3 = {
          partner_id: 'dinum-dn',
          item_type: 'Service3',
          kind: 'catalog',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const servicesItem4 = {
          partner_id: 'psl',
          item_type: 'Service4',
          kind: 'sos',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-2'],
          with_silent_login: true,
        };
        const servicesItem5 = {
          partner_id: 'dinum-dn',
          item_type: 'Service5',
          kind: 'sos',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-3'],
          with_silent_login: false,
        };
        const servicesItem6 = {
          partner_id: 'dinum-dn',
          item_type: 'Service6',
          kind: 'sos',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const servicesItem7 = {
          partner_id: 'psl',
          item_type: 'Service7',
          kind: 'steps',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-2'],
          with_silent_login: true,
        };
        const servicesItem8 = {
          partner_id: 'dinum-dn',
          item_type: 'Service8',
          kind: 'steps',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-3'],
          with_silent_login: false,
        };
        const servicesItem9 = {
          partner_id: 'dinum-dn',
          item_type: 'Service9',
          kind: 'steps',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const services = new Services({
          items: [
            servicesItem1,
            servicesItem2,
            servicesItem3,
            servicesItem4,
            servicesItem5,
            servicesItem6,
            servicesItem7,
            servicesItem8,
            servicesItem9,
          ],
          universes: [universe1, universe2, universe3, universe4],
        });

        // When
        const catalog1 = services.getCatalogForUniverse('universe-1');
        const catalog2 = services.getCatalogForUniverse('universe-2');
        const catalog3 = services.getCatalogForUniverse('universe-3');
        const catalog4 = services.getCatalogForUniverse('universe-4');

        // Then
        expect(catalog1.length).toEqual(2);
        expect(catalog1[0].id).toEqual('catalog:psl:Service1');
        expect(catalog1[1].id).toEqual('catalog:dinum-dn:Service2');
        expect(catalog2.length).toEqual(1);
        expect(catalog2[0].id).toEqual('catalog:psl:Service1');
        expect(catalog3.length).toEqual(1);
        expect(catalog3[0].id).toEqual('catalog:dinum-dn:Service2');
        expect(catalog4.length).toEqual(0);
      });
    });
    describe('getStepsForUniverse', () => {
      test('should get steps of the universe', async () => {
        // Given
        const universe1 = {
          id: 'universe-1',
          title: 'Univers 1',
          pictogram: 'picto-1',
          organisms: [],
        };
        const universe2 = {
          id: 'universe-2',
          title: 'Univers 2',
          pictogram: 'picto-2',
          organisms: [],
        };
        const universe3 = {
          id: 'universe-3',
          title: 'Univers 3',
          pictogram: 'picto-3',
          organisms: [],
        };
        const universe4 = {
          id: 'universe-4',
          title: 'Univers 4',
          pictogram: 'picto-4',
          organisms: [],
        };
        const servicesItem1 = {
          partner_id: 'psl',
          item_type: 'Service1',
          kind: 'catalog',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-2'],
          with_silent_login: true,
        };
        const servicesItem2 = {
          partner_id: 'dinum-dn',
          item_type: 'Service2',
          kind: 'catalog',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-3'],
          with_silent_login: false,
        };
        const servicesItem3 = {
          partner_id: 'dinum-dn',
          item_type: 'Service3',
          kind: 'catalog',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const servicesItem4 = {
          partner_id: 'psl',
          item_type: 'Service4',
          kind: 'sos',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-2'],
          with_silent_login: true,
        };
        const servicesItem5 = {
          partner_id: 'dinum-dn',
          item_type: 'Service5',
          kind: 'sos',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-3'],
          with_silent_login: false,
        };
        const servicesItem6 = {
          partner_id: 'dinum-dn',
          item_type: 'Service6',
          kind: 'sos',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const servicesItem7 = {
          partner_id: 'psl',
          item_type: 'Service7',
          kind: 'steps',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-2'],
          with_silent_login: true,
        };
        const servicesItem8 = {
          partner_id: 'dinum-dn',
          item_type: 'Service8',
          kind: 'steps',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: ['universe-1', 'universe-3'],
          with_silent_login: false,
        };
        const servicesItem9 = {
          partner_id: 'dinum-dn',
          item_type: 'Service9',
          kind: 'steps',
          title: 'title',
          service_name: 'service name',
          description: 'description',
          url: 'http://external-url',
          icon: 'icon',
          universes: [],
          with_silent_login: false,
        };
        const services = new Services({
          items: [
            servicesItem1,
            servicesItem2,
            servicesItem3,
            servicesItem4,
            servicesItem5,
            servicesItem6,
            servicesItem7,
            servicesItem8,
            servicesItem9,
          ],
          universes: [universe1, universe2, universe3, universe4],
        });

        // When
        const steps1 = services.getStepsForUniverse('universe-1');
        const steps2 = services.getStepsForUniverse('universe-2');
        const steps3 = services.getStepsForUniverse('universe-3');
        const steps4 = services.getStepsForUniverse('universe-4');

        // Then
        expect(steps1.length).toEqual(2);
        expect(steps1[0].id).toEqual('steps:psl:Service7');
        expect(steps1[1].id).toEqual('steps:dinum-dn:Service8');
        expect(steps2.length).toEqual(1);
        expect(steps2[0].id).toEqual('steps:psl:Service7');
        expect(steps3.length).toEqual(1);
        expect(steps3[0].id).toEqual('steps:dinum-dn:Service8');
        expect(steps4.length).toEqual(0);
      });
    });
  });
  describe('buildServices', () => {
    test('should retrieve sources and init services with them', async () => {
      // Given
      const servicesItem1 = {
        partner_id: 'psl',
        item_type: 'OperationTranquilliteVacances',
        kind: 'catalog',
        title: 'Opération Tranquillité Vacances',
        service_name: 'Sécurisez votre logement',
        description: 'Vous partez en vacances ? **Securisez votre logement.**',
        url: 'http://external-url',
        icon: 'icon',
        universes: [],
        with_silent_login: true,
      };
      const servicesItem2 = {
        partner_id: 'psl',
        item_type: 'OperationTranquilliteVacances',
        kind: 'sos',
        title: 'Opération Tranquillité Vacances',
        service_name: 'Sécurisez votre logement',
        description: 'Vous partez en vacances ? **Securisez votre logement.**',
        url: 'http://external-url',
        icon: 'icon',
        universes: [],
        with_silent_login: true,
      };
      const servicesItem3 = {
        partner_id: 'psl',
        item_type: 'OperationTranquilliteVacances',
        kind: 'steps',
        title: 'Opération Tranquillité Vacances',
        service_name: 'Sécurisez votre logement',
        description: 'Vous partez en vacances ? **Securisez votre logement.**',
        url: 'http://external-url',
        icon: 'icon',
        universes: [],
        with_silent_login: true,
      };
      const universe1 = {
        id: 'id1',
        title: 'Univers 1',
        pictogram: 'picto-1',
        organisms: [],
      };
      const spy = vi.spyOn(apiServicesMethods, 'retrieveServices').mockResolvedValue({
        items: [servicesItem1, servicesItem2, servicesItem3],
        universes: [universe1],
      });

      // When
      const services = await buildServices();

      // Then
      expect(spy).toHaveBeenCalledTimes(1);
      expect(services).toBeInstanceOf(Services);
      expect(services.catalog.length).equal(1);
      expect(
        services.catalog[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.sos.length).equal(1);
      expect(
        services.sos[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.steps.length).equal(1);
      expect(
        services.steps[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.universes.length).equal(1);
      expect(
        services.universes[0].equals(new Universe('id1', 'Univers 1', 'picto-1', []))
      ).toBe(true);
    });
  });
  describe('buildServicesFromLocalStorage', () => {
    test('should init services with data from localStorage when localStorage has data', async () => {
      // Given
      const apiServicesData = {
        items: [
          {
            partner_id: 'psl',
            item_type: 'OperationTranquilliteVacances',
            kind: 'catalog',
            title: 'Opération Tranquillité Vacances',
            service_name: 'Sécurisez votre logement',
            description: 'Vous partez en vacances ? **Securisez votre logement.**',
            url: 'http://external-url',
            icon: 'icon',
            universes: [],
            with_silent_login: true,
            created_at: '2026-02-23T17:24:00Z',
            updated_at: '2026-02-24T17:24:00Z',
          },
          {
            partner_id: 'psl',
            item_type: 'OperationTranquilliteVacances',
            kind: 'sos',
            title: 'Opération Tranquillité Vacances',
            service_name: 'Sécurisez votre logement',
            description: 'Vous partez en vacances ? **Securisez votre logement.**',
            url: 'http://external-url',
            icon: 'icon',
            universes: [],
            with_silent_login: true,
            created_at: '2026-01-26T17:24:00Z',
            updated_at: '2026-01-27T17:24:00Z',
          },
          {
            partner_id: 'psl',
            item_type: 'OperationTranquilliteVacances',
            kind: 'steps',
            title: 'Opération Tranquillité Vacances',
            service_name: 'Sécurisez votre logement',
            description: 'Vous partez en vacances ? **Securisez votre logement.**',
            url: 'http://external-url',
            icon: 'icon',
            universes: [],
            with_silent_login: true,
            created_at: '2026-01-20T17:24:00Z',
            updated_at: '2026-01-21T17:24:00Z',
          },
        ],
        universes: [
          {
            id: 'id1',
            title: 'Univers 1',
            pictogram: 'picto-1',
            organisms: [],
          },
        ],
      };

      window.localStorage.setItem('services_source', JSON.stringify(apiServicesData));

      const spy = vi.spyOn(apiServicesMethods, 'retrieveServices');

      // When
      const services = await buildServicesFromLocalStorage();

      // Then
      expect(spy).not.toHaveBeenCalled();
      expect(services).toBeInstanceOf(Services);
      expect(services.catalog.length).equal(1);
      expect(
        services.catalog[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.sos.length).equal(1);
      expect(
        services.sos[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.steps.length).equal(1);
      expect(
        services.steps[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.universes.length).equal(1);
      expect(
        services.universes[0].equals(new Universe('id1', 'Univers 1', 'picto-1', []))
      ).toBe(true);
    });

    test('should retrieve sources and init services with them when localStorage is empty', async () => {
      // Given
      window.localStorage.removeItem('internal_services_source');

      const servicesItem1 = {
        partner_id: 'psl',
        item_type: 'OperationTranquilliteVacances',
        kind: 'catalog',
        title: 'Opération Tranquillité Vacances',
        service_name: 'Sécurisez votre logement',
        description: 'Vous partez en vacances ? **Securisez votre logement.**',
        url: 'http://external-url',
        icon: 'icon',
        universes: [],
        with_silent_login: true,
      };
      const servicesItem2 = {
        partner_id: 'psl',
        item_type: 'OperationTranquilliteVacances',
        kind: 'sos',
        title: 'Opération Tranquillité Vacances',
        service_name: 'Sécurisez votre logement',
        description: 'Vous partez en vacances ? **Securisez votre logement.**',
        url: 'http://external-url',
        icon: 'icon',
        universes: [],
        with_silent_login: true,
      };
      const servicesItem3 = {
        partner_id: 'psl',
        item_type: 'OperationTranquilliteVacances',
        kind: 'steps',
        title: 'Opération Tranquillité Vacances',
        service_name: 'Sécurisez votre logement',
        description: 'Vous partez en vacances ? **Securisez votre logement.**',
        url: 'http://external-url',
        icon: 'icon',
        universes: [],
        with_silent_login: true,
      };
      const universe1 = {
        id: 'id1',
        title: 'Univers 1',
        pictogram: 'picto-1',
        organisms: [],
      };
      const spy = vi.spyOn(apiServicesMethods, 'retrieveServices').mockResolvedValue({
        items: [servicesItem1, servicesItem2, servicesItem3],
        universes: [universe1],
      });

      // When
      const services = await buildServicesFromLocalStorage();

      // Then
      expect(spy).toHaveBeenCalledTimes(1);
      expect(services).toBeInstanceOf(Services);
      expect(services.catalog.length).equal(1);
      expect(
        services.catalog[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.sos.length).equal(1);
      expect(
        services.sos[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.steps.length).equal(1);
      expect(
        services.steps[0].equals(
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
          )
        )
      ).toBe(true);
      expect(services.universes.length).equal(1);
      expect(
        services.universes[0].equals(new Universe('id1', 'Univers 1', 'picto-1', []))
      ).toBe(true);
    });
  });
});
