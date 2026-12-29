import { beforeEach, describe, expect, test, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import * as envModule from '$env/static/public';
import { Agenda } from '$lib/agenda';
import type { APIAgendaItem } from '$lib/api-agenda';
import { AutoPromo, AutoPromoItem } from '$lib/auto-promo';
import * as personalDataConsentMethods from '$lib/personal-data-consent';
import { PersonalDataConsent } from '$lib/personal-data-consent';
import { userStore } from '$lib/state/User.svelte';
import { mockAddress, mockUserInfo } from '$tests/utils';

describe('/auto-promo.ts', () => {
  beforeEach(async () => {
    vi.mock('$env/static/public', async (importOriginal) => {
      const original = (await importOriginal()) as Record<string, unknown>;
      return Promise.resolve({
        ...original,
        PUBLIC_FEATURE_FLAG_OTV_AUTOPROMO_ENABLED: 'true',
      });
    });
    vi.mocked(envModule).PUBLIC_FEATURE_FLAG_OTV_AUTOPROMO_ENABLED = 'true';
    await userStore.login(mockUserInfo);
  });

  describe('AutoPromo', () => {
    test('user has not given personal data consent', async () => {
      // Given
      userStore.connected?.setAddress(mockAddress);
      const agenda = new Agenda();

      const apiPersonalDataConsent = { consent_datetime: null };
      const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
      vi.spyOn(
        personalDataConsentMethods,
        'buildPersonalDataConsent'
      ).mockResolvedValue(personalDataConsent);

      // When
      const autoPromo = new AutoPromo(agenda, personalDataConsent);

      // Then
      expect(autoPromo.items.length).equal(1);
      expect(
        autoPromo.items[0].equals(
          new AutoPromoItem(
            'personal-data',
            'Gagnez du temps',
            'En utilisant vos données administratives',
            '',
            'document/contract',
            'PersonalDataConsentModal'
          )
        )
      ).toBe(true);
    });

    test('user has no address (null) and no school holiday eligible for an otv', async () => {
      // Given
      delete userStore.connected?.identity?.address;
      const agenda = new Agenda();
      vi.spyOn(agenda, 'holidayForOTV', 'get').mockReturnValue(null);

      const apiPersonalDataConsent = {
        consent_datetime: new Date('2026-02-21T15:50:00Z'),
      };
      const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
      vi.spyOn(
        personalDataConsentMethods,
        'buildPersonalDataConsent'
      ).mockResolvedValue(personalDataConsent);

      // When
      const autoPromo = new AutoPromo(agenda, personalDataConsent);

      // Then
      expect(autoPromo.items.length).equal(1);
      expect(
        autoPromo.items[0].equals(
          new AutoPromoItem(
            'address',
            'Renseignez votre adresse',
            'Gagnez du temps en la renseignant une seule fois',
            '/#/profile/addresses/edit-address',
            'buildings/house',
            null
          )
        )
      ).toBe(true);
    });

    test('user has no address (empty) and a school holiday eligible for an otv', async () => {
      // Given
      const agenda = new Agenda();
      vi.spyOn(agenda, 'holidayForOTV', 'get').mockReturnValue({
        kinds: ['school-holiday'],
        title: 'Holiday',
        description: '',
        date: null,
        start_date: new Date('2026-02-06T23:00:00Z'),
        end_date: new Date('2026-02-22T23:00:00Z'),
        zones: ['Zone A'],
        emoji: 'foo',
      } as APIAgendaItem);

      const apiPersonalDataConsent = {
        consent_datetime: new Date('2026-02-21T15:50:00Z'),
      };
      const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
      vi.spyOn(
        personalDataConsentMethods,
        'buildPersonalDataConsent'
      ).mockResolvedValue(personalDataConsent);

      // When
      const autoPromo = new AutoPromo(agenda, personalDataConsent);

      // Then
      expect(autoPromo.items.length).equal(2);
      expect(
        autoPromo.items[0].equals(
          new AutoPromoItem(
            'address',
            'Renseignez votre adresse',
            'Gagnez du temps en la renseignant une seule fois',
            '/#/profile/addresses/edit-address',
            'buildings/house',
            null
          )
        )
      ).toBe(true);
      expect(
        autoPromo.items[1].equals(
          new AutoPromoItem(
            'otv',
            'Opération Tranquillité Vacances',
            'Protégez votre domicile pendant votre absence',
            '/#/services/service/psl/OperationTranquilliteVacances?date=2026-01-17',
            'map/luggage',
            null
          )
        )
      ).toBe(true);
    });

    test('user has no address (empty) and a school holiday eligible for an otv - otv disabled', async () => {
      // Given
      vi.mocked(envModule).PUBLIC_FEATURE_FLAG_OTV_AUTOPROMO_ENABLED = 'false';
      const agenda = new Agenda();
      vi.spyOn(agenda, 'holidayForOTV', 'get').mockReturnValue({
        kinds: ['school-holiday'],
        title: 'Holiday',
        description: '',
        date: null,
        start_date: new Date('2026-02-06T23:00:00Z'),
        end_date: new Date('2026-02-22T23:00:00Z'),
        zones: ['Zone A'],
        emoji: 'foo',
      } as APIAgendaItem);

      const apiPersonalDataConsent = {
        consent_datetime: new Date('2026-02-21T15:50:00Z'),
      };
      const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
      vi.spyOn(
        personalDataConsentMethods,
        'buildPersonalDataConsent'
      ).mockResolvedValue(personalDataConsent);

      // When
      const autoPromo = new AutoPromo(agenda, personalDataConsent);

      // Then
      expect(autoPromo.items.length).equal(1);
      expect(
        autoPromo.items[0].equals(
          new AutoPromoItem(
            'address',
            'Renseignez votre adresse',
            'Gagnez du temps en la renseignant une seule fois',
            '/#/profile/addresses/edit-address',
            'buildings/house',
            null
          )
        )
      ).toBe(true);
    });

    test('user has address and no school holiday eligible for an otv', async () => {
      // Given
      userStore.connected?.setAddress(mockAddress);
      const agenda = new Agenda();
      vi.spyOn(agenda, 'holidayForOTV', 'get').mockReturnValue(null);

      const apiPersonalDataConsent = {
        consent_datetime: new Date('2026-02-21T15:50:00Z'),
      };
      const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
      vi.spyOn(
        personalDataConsentMethods,
        'buildPersonalDataConsent'
      ).mockResolvedValue(personalDataConsent);

      // When
      const autoPromo = new AutoPromo(agenda, personalDataConsent);

      // Then
      expect(autoPromo.items.length).equal(0);
    });

    test('user has address and a school holiday eligible for an otv', async () => {
      // Given
      userStore.connected?.setAddress(mockAddress);
      const agenda = new Agenda();
      vi.spyOn(agenda, 'holidayForOTV', 'get').mockReturnValue({
        kinds: ['school-holiday'],
        title: 'Holiday',
        description: '',
        date: null,
        start_date: new Date('2026-02-06T23:00:00Z'),
        end_date: new Date('2026-02-22T23:00:00Z'),
        zones: ['Zone A'],
        emoji: 'foo',
      } as APIAgendaItem);

      const apiPersonalDataConsent = {
        consent_datetime: new Date('2026-02-21T15:50:00Z'),
      };
      const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
      vi.spyOn(
        personalDataConsentMethods,
        'buildPersonalDataConsent'
      ).mockResolvedValue(personalDataConsent);

      // When
      const autoPromo = new AutoPromo(agenda, personalDataConsent);

      // Then
      expect(autoPromo.items.length).equal(1);
      expect(
        autoPromo.items[0].equals(
          new AutoPromoItem(
            'otv',
            'Opération Tranquillité Vacances',
            'Protégez votre domicile pendant votre absence',
            '/#/services/service/psl/OperationTranquilliteVacances?date=2026-01-17',
            'map/luggage',
            null
          )
        )
      ).toBe(true);
    });

    test('user has address and a school holiday eligible for an otv - otv disabled', async () => {
      // Given
      vi.mocked(envModule).PUBLIC_FEATURE_FLAG_OTV_AUTOPROMO_ENABLED = 'false';
      userStore.connected?.setAddress(mockAddress);
      const agenda = new Agenda();
      vi.spyOn(agenda, 'holidayForOTV', 'get').mockReturnValue({
        kinds: ['school-holiday'],
        title: 'Holiday',
        description: '',
        date: null,
        start_date: new Date('2026-02-06T23:00:00Z'),
        end_date: new Date('2026-02-22T23:00:00Z'),
        zones: ['Zone A'],
        emoji: 'foo',
      } as APIAgendaItem);

      const apiPersonalDataConsent = {
        consent_datetime: new Date('2026-02-21T15:50:00Z'),
      };
      const personalDataConsent = new PersonalDataConsent(apiPersonalDataConsent);
      vi.spyOn(
        personalDataConsentMethods,
        'buildPersonalDataConsent'
      ).mockResolvedValue(personalDataConsent);

      // When
      const autoPromo = new AutoPromo(agenda, personalDataConsent);

      // Then
      expect(autoPromo.items.length).equal(0);
    });
  });
});
