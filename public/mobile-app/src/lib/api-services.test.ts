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
  internal: {
    status: 'success',
    items: [
      {
        partner_id: 'psl',
        item_type: 'OperationTranquilliteVacances',
        kind: 'catalog',
        title: 'Opération Tranquillité Vacances',
        service_name:
          'Inscrivez-vous pour protéger votre domicile pendant votre absence',
        description:
          'Pendant toute absence prolongée de votre domicile, vous pouvez vous inscrire à l’**opération tranquillité vacances**.',
        url: 'https://localhost:5173/mademarche/demarcheGenerique/?codeDemarche=OperationTranquilliteVacances&caller={back_param_token_jwt}',
        icon: '',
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
        with_silent_login: false,
        created_at: '2026-01-26T17:24:00Z',
        updated_at: '2026-01-27T17:24:00Z',
      },
    ],
    expires_at: new Date('2025-11-02T12:00:00Z'),
  },
};

type APIServicesItemsKey = keyof typeof apiServicesData;
type NullableAPIServicesItems = {
  [K in APIServicesItemsKey]: (typeof apiServicesData)[K] | null;
};

describe('/api-services', () => {
  describe('retrieveServices', () => {
    test('should get services items from API', async () => {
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
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        '/api/v1/users/data/services?filter-items=internal'
      );
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem('internal_services_source')).toEqual(
        JSON.stringify(apiServicesData.internal)
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test('should get services items from API - with error', async () => {
      // Given
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response('error', { status: 400 }));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        '/api/v1/users/data/services?filter-items=internal'
      );
      expect(result).toEqual({
        internal: [],
      });
      expect(window.localStorage.getItem('internal_services_source')).toBeNull();
      expect(window.localStorage.getItem('services_minisearch')).not.toBeNull();
    });

    test('should get services items from localstorage', async () => {
      // Given
      window.localStorage.setItem(
        'internal_services_source',
        JSON.stringify(apiServicesData.internal)
      );
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem('services_minisearch')).not.toBeNull();
    });

    test('should get services items from API - no date param', async () => {
      // Given
      window.localStorage.setItem(
        'internal_services_source',
        JSON.stringify(apiServicesData.internal)
      );
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify(apiServicesData), { status: 200 })
        );
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices();

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        '/api/v1/users/data/services?filter-items=internal'
      );
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem('internal_services_source')).toEqual(
        JSON.stringify(apiServicesData.internal)
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test.each(
      Object.keys(apiServicesData) as APIServicesItemsKey[]
    )('should get services items from API - services items entry is missing in localstorage ($0)', async (key: APIServicesItemsKey) => {
      // Given
      for (const key2 of Object.keys(apiServicesData) as APIServicesItemsKey[]) {
        if (key2 === key) {
          continue;
        }
        window.localStorage.setItem(
          `${key2}_services_source`,
          JSON.stringify(apiServicesData[key2])
        );
      }
      const responseData: NullableAPIServicesItems = {
        internal: null,
      };
      responseData[key] = apiServicesData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/services?filter-items=${key}`
      );
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem(`${key}_services_source`)).toEqual(
        JSON.stringify(apiServicesData[key])
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test.each(
      Object.keys(apiServicesData) as APIServicesItemsKey[]
    )('should get services items from API - services items entry is wrong in localstorage ($0)', async (key: APIServicesItemsKey) => {
      // Given
      for (const key2 of Object.keys(apiServicesData) as APIServicesItemsKey[]) {
        if (key2 === key) {
          window.localStorage.setItem(`${key2}_services_source`, 'wrong');
          continue;
        }
        window.localStorage.setItem(
          `${key2}_services_source`,
          JSON.stringify(apiServicesData[key2])
        );
      }
      const responseData: NullableAPIServicesItems = {
        internal: null,
      };
      responseData[key] = apiServicesData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/services?filter-items=${key}`
      );
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem(`${key}_services_source`)).toEqual(
        JSON.stringify(apiServicesData[key])
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test.each(
      Object.keys(apiServicesData) as APIServicesItemsKey[]
    )('should get services items from API - services items entry is in failed status in localstorage ($0)', async (key: APIServicesItemsKey) => {
      // Given
      for (const key2 of Object.keys(apiServicesData) as APIServicesItemsKey[]) {
        if (key2 === key) {
          window.localStorage.setItem(
            `${key2}_services_source`,
            JSON.stringify({ status: 'failed' })
          );
          continue;
        }
        window.localStorage.setItem(
          `${key2}_services_source`,
          JSON.stringify(apiServicesData[key2])
        );
      }
      const responseData: NullableAPIServicesItems = {
        internal: null,
      };
      responseData[key] = apiServicesData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/services?filter-items=${key}`
      );
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem(`${key}_services_source`)).toEqual(
        JSON.stringify(apiServicesData[key])
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test.each(
      Object.keys(apiServicesData) as APIServicesItemsKey[]
    )('should get services items from API - services items entry has no expiration in localstorage ($0)', async (key: APIServicesItemsKey) => {
      // Given
      for (const key2 of Object.keys(apiServicesData) as APIServicesItemsKey[]) {
        if (key2 === key) {
          const { expires_at, ...entry } = { ...apiServicesData[key2] }; // old entry, no expiration date
          window.localStorage.setItem(`${key2}_services_source`, JSON.stringify(entry));
          continue;
        }
        window.localStorage.setItem(
          `${key2}_services_source`,
          JSON.stringify(apiServicesData[key2])
        );
      }
      const responseData: NullableAPIServicesItems = {
        internal: null,
      };
      responseData[key] = apiServicesData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/services?filter-items=${key}`
      );
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem(`${key}_services_source`)).toEqual(
        JSON.stringify(apiServicesData[key])
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test.each(
      Object.keys(apiServicesData) as APIServicesItemsKey[]
    )('should get services items from API - services items entry has no expiration in localstorage - with error ($0)', async (key: APIServicesItemsKey) => {
      // Given
      const apiServicesData2: NullableAPIServicesItems = {
        internal: null,
      };
      for (const key2 of Object.keys(apiServicesData) as APIServicesItemsKey[]) {
        if (key2 === key) {
          const { expires_at, ...entry } = { ...apiServicesData[key2] }; // old entry, no expiration date
          apiServicesData2[key2] = entry as (typeof apiServicesData)[typeof key2];
          window.localStorage.setItem(
            `${key2}_services_source`,
            JSON.stringify(apiServicesData2[key2])
          );
          continue;
        }
        apiServicesData2[key2] = apiServicesData[key2];
        window.localStorage.setItem(
          `${key2}_services_source`,
          JSON.stringify(apiServicesData2[key2])
        );
      }
      const responseData: NullableAPIServicesItems = {
        internal: null,
      };
      const { ...entry } = apiServicesData[key];
      entry.status = 'failed';
      responseData[key] = entry;
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/services?filter-items=${key}`
      );
      expect(result).toEqual({
        internal: apiServicesData2.internal?.items,
      });
      expect(window.localStorage.getItem(`${key}_services_source`)).toEqual(
        JSON.stringify(apiServicesData2[key])
      );
      expect(window.localStorage.getItem('services_minisearch')).not.toBeNull();
    });

    test.each(
      Object.keys(apiServicesData) as APIServicesItemsKey[]
    )('should get services items from API - services items entry is expired in localstorage ($0)', async (key: APIServicesItemsKey) => {
      // Given
      for (const key2 of Object.keys(apiServicesData) as APIServicesItemsKey[]) {
        if (key2 === key) {
          const entry = { ...apiServicesData[key2] };
          entry.expires_at = new Date('2025-11-01T11:59:59Z'); // expired
          window.localStorage.setItem(`${key2}_services_source`, JSON.stringify(entry));
          continue;
        }
        window.localStorage.setItem(
          `${key2}_services_source`,
          JSON.stringify(apiServicesData[key2])
        );
      }
      const responseData: NullableAPIServicesItems = {
        internal: null,
      };
      responseData[key] = apiServicesData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/services?filter-items=${key}`
      );
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem(`${key}_services_source`)).toEqual(
        JSON.stringify(apiServicesData[key])
      );
      expect(window.localStorage.getItem('services_minisearch')).toBeNull();
    });

    test.each(
      Object.keys(apiServicesData) as APIServicesItemsKey[]
    )('should get services items from API - services items entry is not expired in localstorage ($0)', async (key: APIServicesItemsKey) => {
      // Given
      for (const key2 of Object.keys(apiServicesData) as APIServicesItemsKey[]) {
        if (key2 === key) {
          const entry = { ...apiServicesData[key2] };
          entry.expires_at = new Date('2025-11-01T12:00:00Z'); // not yet expired
          window.localStorage.setItem(`${key2}_services_source`, JSON.stringify(entry));
          continue;
        }
        window.localStorage.setItem(
          `${key2}_services_source`,
          JSON.stringify(apiServicesData[key2])
        );
      }
      window.localStorage.setItem('services_minisearch', 'some data');

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
      expect(window.localStorage.getItem('services_minisearch')).not.toBeNull();
    });

    test('should store API services items in localStorage', async () => {
      // Given
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify(apiServicesData), { status: 200 })
      );

      // When
      const result = await retrieveServices(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(window.localStorage.getItem('internal_services_source')).toEqual(
        '{"status":"success","items":' +
          JSON.stringify(result.internal) +
          ',"expires_at":"2025-11-02T12:00:00.000Z"}'
      );
    });
  });

  describe('retrieveServicesFromLocalStorage', () => {
    test('should get followup items from localstorage when localstorage has data', async () => {
      // Given
      window.localStorage.setItem(
        'internal_services_source',
        JSON.stringify(apiServicesData.internal)
      );

      // When
      const result = await retrieveServicesFromLocalStorage(
        new Date('2025-11-01T12:00:00Z')
      );

      // Then
      expect(result).toEqual({
        internal: apiServicesData.internal.items,
      });
    });

    test('should return null when localstorage has no data', async () => {
      // Given
      window.localStorage.removeItem('internal_services_source');

      // When
      const result = await retrieveServicesFromLocalStorage(
        new Date('2025-11-01T12:00:00Z')
      );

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
