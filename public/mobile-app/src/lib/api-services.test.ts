import { describe, expect, test, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { waitFor } from '@testing-library/svelte';
import {
  getServicesItemParameters,
  isParameterKey,
  retrieveServices,
  retrieveServicesFromLocalStorage,
} from '$lib/api-services';

const apiServicesData = {
  items: [
    {
      partner_id: 'psl',
      item_type: 'OperationTranquilliteVacances',
      kind: 'catalog',
      title: 'Opération Tranquillité Vacances',
      service_name: 'Inscrivez-vous pour protéger votre domicile pendant votre absence',
      description:
        'Pendant toute absence prolongée de votre domicile, vous pouvez vous inscrire à l’**opération tranquillité vacances**.',
      url: 'https://localhost:5173/mademarche/demarcheGenerique/?codeDemarche=OperationTranquilliteVacances&caller={back_param_token_jwt}',
      icon: '',
      universes: ['univers-1', 'univers-2'],
      with_silent_login: true,
      created_at: '2026-02-23T17:24:00Z',
      updated_at: '2026-02-24T17:24:00Z',
    },
    {
      partner_id: 'dinum-dn',
      item_type: 'ContacterAMI',
      kind: 'sos',
      title: 'Contacter l’équipe AMI',
      service_name: 'Faites-nous votre retour',
      description:
        'Pour tout retour sur l’application AMI, vous pouvez nous contacter par le biais de ce formulaire',
      url: 'https://localhost:5173/commencer/todo?id_hash_fc={fc_hash}&id_version={app_version_id}',
      icon: 'fr-icon-earth-line',
      universes: [],
      with_silent_login: false,
      created_at: '2026-01-26T17:24:00Z',
      updated_at: '2026-01-27T17:24:00Z',
    },
  ],
  universes: [
    {
      id: 'univers-1',
      title: 'Univers 1',
      pictogram: 'pictogram-1',
      organisms: [
        {
          title: 'Organisme 1',
          url: 'url-organisme-1',
        },
      ],
    },
    {
      id: 'univers-2',
      title: 'Univers 2',
      pictogram: 'pictogram-2',
      organisms: [
        {
          title: 'Organisme 2',
          url: 'url-organisme-2',
        },
        {
          title: 'Organisme 3',
          url: 'url-organisme-3',
        },
      ],
    },
  ],
  expires_at: new Date('2025-11-02T12:00:00Z'),
};

describe('/api-services', () => {
  describe('retrieveServices', () => {
    test('should get services from API', async () => {
      // Given
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify(apiServicesData), { status: 200 })
        );
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith('/api/v1/users/data/services');
      expect(result).toEqual({
        items: apiServicesData.items,
        universes: apiServicesData.universes,
      });
      expect(window.localStorage.getItem('services_source')).toEqual(
        JSON.stringify(apiServicesData)
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test('should get services from API - with error', async () => {
      // Given
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response('error', { status: 400 }));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith('/api/v1/users/data/services');
      expect(result).toEqual({
        items: [],
        universes: [],
      });
      expect(window.localStorage.getItem('services_source')).toBeNull();
      expect(window.localStorage.getItem('services_minisearch')).not.toBeNull();
    });

    test('should get services from localstorage', async () => {
      // Given
      window.localStorage.setItem('services_source', JSON.stringify(apiServicesData));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(result).toEqual({
        items: apiServicesData.items,
        universes: apiServicesData.universes,
      });
      expect(window.localStorage.getItem('services_minisearch')).not.toBeNull();
    });

    test('should get services from API - no date param', async () => {
      // Given
      window.localStorage.setItem('services_source', JSON.stringify(apiServicesData));
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify(apiServicesData), { status: 200 })
        );
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices();

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith('/api/v1/users/data/services');
      expect(result).toEqual({
        items: apiServicesData.items,
        universes: apiServicesData.universes,
      });
      expect(window.localStorage.getItem('services_source')).toEqual(
        JSON.stringify(apiServicesData)
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test('should get services from API - services entry is wrong in localstorage', async () => {
      // Given
      window.localStorage.setItem('services_source', 'wrong');
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify(apiServicesData), { status: 200 })
        );
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith('/api/v1/users/data/services');
      expect(result).toEqual({
        items: apiServicesData.items,
        universes: apiServicesData.universes,
      });
      expect(window.localStorage.getItem('services_source')).toEqual(
        JSON.stringify(apiServicesData)
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test('should get services from API - services entry has no expiration in localstorage', async () => {
      // Given
      const { expires_at, ...entry } = { ...apiServicesData }; // old entry, no expiration date
      window.localStorage.setItem('services_source', JSON.stringify(entry));
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify(apiServicesData), { status: 200 })
        );
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith('/api/v1/users/data/services');
      expect(result).toEqual({
        items: apiServicesData.items,
        universes: apiServicesData.universes,
      });
      expect(window.localStorage.getItem('services_source')).toEqual(
        JSON.stringify(apiServicesData)
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test('should get services from API - services entry is expired in localstorage', async () => {
      // Given
      const entry = { ...apiServicesData };
      entry.expires_at = new Date('2025-11-01T11:59:59Z'); // expired
      window.localStorage.setItem('services_source', JSON.stringify(entry));
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify(apiServicesData), { status: 200 })
        );
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith('/api/v1/users/data/services');
      expect(result).toEqual({
        items: apiServicesData.items,
        universes: apiServicesData.universes,
      });
      expect(window.localStorage.getItem('services_source')).toEqual(
        JSON.stringify(apiServicesData)
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test('should get services items from API - services items entry is not expired in localstorage', async () => {
      // Given
      const entry = { ...apiServicesData };
      entry.expires_at = new Date('2025-11-01T12:00:00Z'); // not yet expired
      window.localStorage.setItem('services_source', JSON.stringify(entry));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(result).toEqual({
        items: apiServicesData.items,
        universes: apiServicesData.universes,
      });
      expect(window.localStorage.getItem('services_minisearch')).not.toBeNull();
    });
  });

  describe('retrieveServicesFromLocalStorage', () => {
    test('should get followup items from localstorage when localstorage has data', async () => {
      // Given
      window.localStorage.setItem('services_source', JSON.stringify(apiServicesData));

      // When
      const result = retrieveServicesFromLocalStorage();

      // Then
      expect(result).toEqual({
        items: apiServicesData.items,
        universes: apiServicesData.universes,
      });
    });

    test('should return null when services items entry is missing in localstorage', async () => {
      // Given
      window.localStorage.removeItem('services_source');

      // When
      const result = retrieveServicesFromLocalStorage();

      // Then
      expect(result).toBeNull();
    });

    test('should return null when services items entry is wrong in localstorage', async () => {
      // Given
      window.localStorage.setItem('services_source', 'wrong');

      // When
      const result = retrieveServicesFromLocalStorage();

      // Then
      expect(result).toBeNull();
    });
  });

  describe('isParameterKey', () => {
    test('should return true only if key is correct', async () => {
      // Given
      const key1 = 'otv_jwt_token';
      const key2 = 'bad-value';

      // When
      const result1 = isParameterKey(key1);
      const result2 = isParameterKey(key2);

      // Then
      expect(result1).toEqual(true);
      expect(result2).toEqual(false);
    });
  });

  describe('getServicesItemParameters', () => {
    test('should get parameters', async () => {
      // Given
      const expectedResponse = { otv_jwt_token: 'fake.jwt.token' };
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ data: expectedResponse }), { status: 200 })
      );

      // When
      const response = await getServicesItemParameters([
        {
          parameter: 'otv_jwt_token',
          values: {
            preferred_username: 'Dupont',
            email: 'some@email.com',
            address_city: 'Paris',
            address_postcode: '75007',
            address_citycode: '75107',
            address_name: 'Avenue de Ségur',
          },
        },
      ]);

      // Then
      await waitFor(() => {
        expect(response).toEqual(expectedResponse);
      });
    });

    test('should return empty otv_jwt_token', async () => {
      // Given
      const expectedResponse = { otv_jwt_token: 'en' };
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ data: expectedResponse }), { status: 200 })
      );

      // When
      const response = await getServicesItemParameters([
        {
          parameter: 'otv_jwt_token',
          values: {
            preferred_username: 'Dupont',
            email: 'some@email.com',
            address_city: 'Paris',
            address_postcode: '75007',
            address_citycode: '75107',
            address_name: 'Avenue de Ségur',
          },
        },
      ]);

      // Then
      await waitFor(() => {
        expect(response).toEqual(expectedResponse);
      });
    });

    test('should return empty result', async () => {
      // Given
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ data: {} }), { status: 200 })
      );

      // When
      const response = await getServicesItemParameters([
        {
          parameter: 'otv_jwt_token',
          values: {
            preferred_username: 'Dupont',
            email: 'some@email.com',
            address_city: 'Paris',
            address_postcode: '75007',
            address_citycode: '75107',
            address_name: 'Avenue de Ségur',
          },
        },
      ]);

      // Then
      await waitFor(() => {
        expect(response).toEqual({});
      });
    });

    test('should return empty string when apiFetch has an error', async () => {
      // Given
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Fetch failed'));

      // When
      const response = await getServicesItemParameters([
        {
          parameter: 'otv_jwt_token',
          values: {
            preferred_username: 'Dupont',
            email: 'some@email.com',
            address_city: 'Paris',
            address_postcode: '75007',
            address_citycode: '75107',
            address_name: 'Avenue de Ségur',
          },
        },
      ]);

      // Then
      await waitFor(() => {
        expect(response).toEqual({});
      });
    });
  });
});
