import { describe, expect, test, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { retrieveAgenda } from '$lib/api-agenda';
import { dateToISO, parseISODate } from '$lib/utils';

const apiAgendaData = {
  school_holidays: {
    status: 'success',
    items: [
      {
        kinds: ['school-holiday'],
        title: 'Holiday 1',
        description: '',
        date: null as Date | null,
        start_date: parseISODate('2025-09-21') as Date | null,
        end_date: parseISODate('2025-12-16') as Date | null,
        zones: [] as string[] | string,
        emoji: '',
      },
      {
        kinds: ['school-holiday'],
        title: 'Holiday 2',
        description: '',
        date: null as Date | null,
        start_date: parseISODate('2025-10-21') as Date | null,
        end_date: parseISODate('2025-11-16') as Date | null,
        zones: [] as string[] | string,
        emoji: '',
      },
    ],
    expires_at: new Date('2025-11-02T12:00:00Z'),
  },
  public_holidays: {
    status: 'success',
    items: [
      {
        kinds: ['public-holiday'],
        title: 'Holiday 3',
        description: '',
        date: parseISODate('2025-09-21') as Date | null,
        start_date: null as Date | null,
        end_date: null as Date | null,
        zones: [] as string[] | string,
        emoji: '',
      },
      {
        kinds: ['public-holiday'],
        title: 'Holiday 4',
        description: '',
        date: parseISODate('2025-10-21') as Date | null,
        start_date: null as Date | null,
        end_date: null as Date | null,
        zones: [] as string[] | string,
        emoji: '',
      },
    ],
    expires_at: new Date('2025-11-02T12:00:00Z'),
  },
  marronniers: {
    status: 'success',
    items: [
      {
        kinds: ['marronnier'],
        title: 'Marronnier 1',
        description: '',
        date: parseISODate('2025-09-21') as Date | null,
        start_date: null as Date | null,
        end_date: null as Date | null,
        zones: [] as string[] | string,
        emoji: '',
      },
    ],
    expires_at: new Date('2025-11-02T12:00:00Z'),
  },
};

type AgendaSourceKey = keyof typeof apiAgendaData;
type NullableAgendaSource = {
  [K in AgendaSourceKey]: (typeof apiAgendaData)[K] | null;
};

describe('/api-agenda', () => {
  describe('retrieveAgenda', () => {
    test('should get agenda items from API', async () => {
      // Given
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify(apiAgendaData), { status: 200 })
        );

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        '/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=school_holidays&filter-items=public_holidays&filter-items=marronniers'
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
      expect(window.localStorage.getItem('school_holidays_agenda_source')).toEqual(
        JSON.stringify(apiAgendaData.school_holidays)
      );
      expect(window.localStorage.getItem('public_holidays_agenda_source')).toEqual(
        JSON.stringify(apiAgendaData.public_holidays)
      );
      expect(window.localStorage.getItem('marronniers_agenda_source')).toEqual(
        JSON.stringify(apiAgendaData.marronniers)
      );
    });

    test('should get agenda items from API - with error', async () => {
      // Given
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response('error', { status: 400 }));

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        '/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=school_holidays&filter-items=public_holidays&filter-items=marronniers'
      );
      expect(result).toEqual({
        school_holidays: [],
        public_holidays: [],
        marronniers: [],
      });
      expect(window.localStorage.getItem('school_holidays_agenda_source')).toEqual(
        null
      );
      expect(window.localStorage.getItem('public_holidays_agenda_source')).toEqual(
        null
      );
      expect(window.localStorage.getItem('marronniers_agenda_source')).toEqual(null);
    });

    test('should get agenda items from localstorage', async () => {
      // Given
      window.localStorage.setItem(
        'school_holidays_agenda_source',
        JSON.stringify(apiAgendaData.school_holidays)
      );
      window.localStorage.setItem(
        'public_holidays_agenda_source',
        JSON.stringify(apiAgendaData.public_holidays)
      );
      window.localStorage.setItem(
        'marronniers_agenda_source',
        JSON.stringify(apiAgendaData.marronniers)
      );

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
    });

    test('should get agenda items from API - no date param', async () => {
      // Given
      window.localStorage.setItem(
        'school_holidays_agenda_source',
        JSON.stringify(apiAgendaData.school_holidays)
      );
      window.localStorage.setItem(
        'public_holidays_agenda_source',
        JSON.stringify(apiAgendaData.public_holidays)
      );
      window.localStorage.setItem(
        'marronniers_agenda_source',
        JSON.stringify(apiAgendaData.marronniers)
      );
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify(apiAgendaData), { status: 200 })
        );

      // When
      const result = await retrieveAgenda();

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/agenda?current_date=${dateToISO(new Date())}&filter-items=school_holidays&filter-items=public_holidays&filter-items=marronniers`
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
      expect(window.localStorage.getItem('school_holidays_agenda_source')).toEqual(
        JSON.stringify(apiAgendaData.school_holidays)
      );
      expect(window.localStorage.getItem('public_holidays_agenda_source')).toEqual(
        JSON.stringify(apiAgendaData.public_holidays)
      );
      expect(window.localStorage.getItem('marronniers_agenda_source')).toEqual(
        JSON.stringify(apiAgendaData.marronniers)
      );
    });

    test.each(
      Object.keys(apiAgendaData) as AgendaSourceKey[]
    )('should get agenda items from API - agenda items entry is missing in localstorage ($0)', async (key: AgendaSourceKey) => {
      // Given
      for (const key2 of Object.keys(apiAgendaData) as AgendaSourceKey[]) {
        if (key2 === key) {
          continue;
        }
        window.localStorage.setItem(
          `${key2}_agenda_source`,
          JSON.stringify(apiAgendaData[key2])
        );
      }
      const responseData: NullableAgendaSource = {
        school_holidays: null,
        public_holidays: null,
        marronniers: null,
      };
      responseData[key] = apiAgendaData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=${key}`
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
      expect(window.localStorage.getItem(`${key}_agenda_source`)).toEqual(
        JSON.stringify(apiAgendaData[key])
      );
    });

    test.each(
      Object.keys(apiAgendaData) as AgendaSourceKey[]
    )('should get agenda items from API - agenda items entry is wrong in localstorage ($0)', async (key: AgendaSourceKey) => {
      // Given
      for (const key2 of Object.keys(apiAgendaData) as AgendaSourceKey[]) {
        if (key2 === key) {
          window.localStorage.setItem(`${key2}_agenda_source`, 'wrong');
          continue;
        }
        window.localStorage.setItem(
          `${key2}_agenda_source`,
          JSON.stringify(apiAgendaData[key2])
        );
      }
      const responseData: NullableAgendaSource = {
        school_holidays: null,
        public_holidays: null,
        marronniers: null,
      };
      responseData[key] = apiAgendaData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=${key}`
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
      expect(window.localStorage.getItem(`${key}_agenda_source`)).toEqual(
        JSON.stringify(apiAgendaData[key])
      );
    });

    test.each(
      Object.keys(apiAgendaData) as AgendaSourceKey[]
    )('should get agenda items from API - agenda items entry is in failed status in localstorage ($0)', async (key: AgendaSourceKey) => {
      // Given
      for (const key2 of Object.keys(apiAgendaData) as AgendaSourceKey[]) {
        if (key2 === key) {
          window.localStorage.setItem(
            `${key2}_agenda_source`,
            JSON.stringify({ status: 'failed' })
          );
          continue;
        }
        window.localStorage.setItem(
          `${key2}_agenda_source`,
          JSON.stringify(apiAgendaData[key2])
        );
      }
      const responseData: NullableAgendaSource = {
        school_holidays: null,
        public_holidays: null,
        marronniers: null,
      };
      responseData[key] = apiAgendaData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=${key}`
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
      expect(window.localStorage.getItem(`${key}_agenda_source`)).toEqual(
        JSON.stringify(apiAgendaData[key])
      );
    });

    test.each(
      Object.keys(apiAgendaData) as AgendaSourceKey[]
    )('should get agenda items from API - agenda items entry has no expiration in localstorage ($0)', async (key: AgendaSourceKey) => {
      // Given
      for (const key2 of Object.keys(apiAgendaData) as AgendaSourceKey[]) {
        if (key2 === key) {
          const { expires_at, ...entry } = { ...apiAgendaData[key2] }; // old entry, no expiration date
          window.localStorage.setItem(`${key2}_agenda_source`, JSON.stringify(entry));
          continue;
        }
        window.localStorage.setItem(
          `${key2}_agenda_source`,
          JSON.stringify(apiAgendaData[key2])
        );
      }
      const responseData: NullableAgendaSource = {
        school_holidays: null,
        public_holidays: null,
        marronniers: null,
      };
      responseData[key] = apiAgendaData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=${key}`
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
      expect(window.localStorage.getItem(`${key}_agenda_source`)).toEqual(
        JSON.stringify(apiAgendaData[key])
      );
    });

    test.each(
      Object.keys(apiAgendaData) as AgendaSourceKey[]
    )('should get agenda items from API - agenda items entry has no expiration in localstorage - with error ($0)', async (key: AgendaSourceKey) => {
      // Given
      const apiAgendaData2: NullableAgendaSource = {
        school_holidays: null,
        public_holidays: null,
        marronniers: null,
      };
      for (const key2 of Object.keys(apiAgendaData) as AgendaSourceKey[]) {
        if (key2 === key) {
          const { expires_at, ...entry } = { ...apiAgendaData[key2] }; // old entry, no expiration date
          apiAgendaData2[key2] = entry as (typeof apiAgendaData)[typeof key2];
          window.localStorage.setItem(
            `${key2}_agenda_source`,
            JSON.stringify(apiAgendaData2[key2])
          );
          continue;
        }
        apiAgendaData2[key2] = apiAgendaData[key2];
        window.localStorage.setItem(
          `${key2}_agenda_source`,
          JSON.stringify(apiAgendaData2[key2])
        );
      }
      const responseData: NullableAgendaSource = {
        school_holidays: null,
        public_holidays: null,
        marronniers: null,
      };
      const { ...entry } = apiAgendaData[key];
      entry.status = 'failed';
      responseData[key] = entry;
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=${key}`
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData2.school_holidays?.items,
        public_holidays: apiAgendaData2.public_holidays?.items,
        marronniers: apiAgendaData2.marronniers?.items,
      });
      expect(window.localStorage.getItem(`${key}_agenda_source`)).toEqual(
        JSON.stringify(apiAgendaData2[key])
      );
    });

    test.each(
      Object.keys(apiAgendaData) as AgendaSourceKey[]
    )('should get agenda items from API - agenda items entry is expired in localstorage ($0)', async (key: AgendaSourceKey) => {
      // Given
      for (const key2 of Object.keys(apiAgendaData) as AgendaSourceKey[]) {
        if (key2 === key) {
          const entry = { ...apiAgendaData[key2] };
          entry.expires_at = new Date('2025-11-01T11:59:59Z'); // expired
          window.localStorage.setItem(`${key2}_agenda_source`, JSON.stringify(entry));
          continue;
        }
        window.localStorage.setItem(
          `${key2}_agenda_source`,
          JSON.stringify(apiAgendaData[key2])
        );
      }
      const responseData: NullableAgendaSource = {
        school_holidays: null,
        public_holidays: null,
        marronniers: null,
      };
      responseData[key] = apiAgendaData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=${key}`
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
      expect(window.localStorage.getItem(`${key}_agenda_source`)).toEqual(
        JSON.stringify(apiAgendaData[key])
      );
    });

    test.each(
      Object.keys(apiAgendaData) as AgendaSourceKey[]
    )('should get agenda items from localstorage - agenda items entry is not expired in localstorage ($0)', async (key: AgendaSourceKey) => {
      // Given
      for (const key2 of Object.keys(apiAgendaData) as AgendaSourceKey[]) {
        if (key2 === key) {
          const entry = { ...apiAgendaData[key2] };
          entry.expires_at = new Date('2025-11-01T12:00:00Z'); // not yet expired
          window.localStorage.setItem(`${key2}_agenda_source`, JSON.stringify(entry));
          continue;
        }
        window.localStorage.setItem(
          `${key2}_agenda_source`,
          JSON.stringify(apiAgendaData[key2])
        );
      }

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
    });

    test.each(
      Object.keys(apiAgendaData) as AgendaSourceKey[]
    )('should get agenda items from API - agenda items entry is not correct in localstorage ($0)', async (key: AgendaSourceKey) => {
      // Given
      for (const key2 of Object.keys(apiAgendaData) as AgendaSourceKey[]) {
        if (key2 === key) {
          const entry = structuredClone(apiAgendaData[key2]);
          delete (entry.items[0] as Partial<(typeof entry.items)[0]>).kinds;
          window.localStorage.setItem(`${key2}_agenda_source`, JSON.stringify(entry));
          continue;
        }
        window.localStorage.setItem(
          `${key2}_agenda_source`,
          JSON.stringify(apiAgendaData[key2])
        );
      }
      const responseData: NullableAgendaSource = {
        school_holidays: null,
        public_holidays: null,
        marronniers: null,
      };
      responseData[key] = apiAgendaData[key];
      const spy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(JSON.stringify(responseData), { status: 200 }));

      // When
      const result = await retrieveAgenda(new Date('2025-11-01T12:00:00Z'));

      // Then
      expect(spy).toHaveBeenCalledExactlyOnceWith(
        `/api/v1/users/data/agenda?current_date=2025-11-01&filter-items=${key}`
      );
      expect(result).toEqual({
        school_holidays: apiAgendaData.school_holidays.items,
        public_holidays: apiAgendaData.public_holidays.items,
        marronniers: apiAgendaData.marronniers.items,
      });
      expect(window.localStorage.getItem(`${key}_agenda_source`)).toEqual(
        JSON.stringify(apiAgendaData[key])
      );
    });
  });
});
