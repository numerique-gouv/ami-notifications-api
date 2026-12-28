import { PUBLIC_FEATURE_FLAG_OTV_AUTOPROMO_ENABLED } from '$env/static/public';
import type { Agenda } from '$lib/agenda';
import type { PersonalDataConsent } from '$lib/personal-data-consent';
import { type User, userStore } from '$lib/state/User.svelte';
import { dateToISO } from '$lib/utils';

const oneday_in_ms = 24 * 60 * 60 * 1000;

export class AutoPromoItem {
  constructor(
    private _kind: 'personal-data' | 'address' | 'otv',
    private _title: string,
    private _description: string,
    private _link: string,
    private _image: string,
    private _component_modal_name: string | null
  ) {}

  equals(other: AutoPromoItem): boolean {
    return JSON.stringify(this) === JSON.stringify(other);
  }

  get kind(): string {
    return this._kind;
  }

  get title(): string {
    return this._title;
  }

  get description(): string {
    return this._description;
  }

  get link(): string {
    return this._link;
  }

  get image(): string {
    return this._image;
  }

  get component_modal_name(): string | null {
    return this._component_modal_name;
  }
}

export class AutoPromo {
  private _items: AutoPromoItem[] = [];
  private _connectedUser: User | null = null;

  constructor(agenda: Agenda, personalDataConsent: PersonalDataConsent) {
    this._connectedUser = userStore.connected;
    if (!this._connectedUser) {
      // user has to be connected
      return;
    }

    const personalDataConsentItem =
      this.buildPersonalDataConsentItem(personalDataConsent);
    if (personalDataConsentItem) {
      this._items.push(personalDataConsentItem);
    }

    const addressItem = this.buildAddressItem();
    if (addressItem) {
      this._items.push(addressItem);
    }

    const OTVItem = this.buildOTVItem(agenda);
    if (OTVItem) {
      this._items.push(OTVItem);
    }
  }

  private buildPersonalDataConsentItem(
    personalDataConsent: PersonalDataConsent
  ): AutoPromoItem | null {
    if (personalDataConsent.consent_datetime) {
      return null;
    }
    return new AutoPromoItem(
      'personal-data',
      'Gagnez du temps',
      'En utilisant vos données administratives',
      '',
      'document/contract',
      'PersonalDataConsentModal'
    );
  }

  private buildAddressItem(): AutoPromoItem | null {
    if (this._connectedUser?.identity?.address) {
      return null;
    }
    return new AutoPromoItem(
      'address',
      'Renseignez votre adresse',
      'Gagnez du temps en la renseignant une seule fois',
      '/#/profile/addresses/edit-address',
      'buildings/house',
      null
    );
  }

  private buildOTVItem(agenda: Agenda): AutoPromoItem | null {
    if (PUBLIC_FEATURE_FLAG_OTV_AUTOPROMO_ENABLED !== 'true') {
      return null;
    }
    const holiday = agenda.holidayForOTV;
    if (!holiday) {
      return null;
    }
    if (!holiday.start_date) {
      // should not happen for public holiday
      return null;
    }
    const startDate = new Date(holiday.start_date.getTime() - 3 * 7 * oneday_in_ms);
    return new AutoPromoItem(
      'otv',
      'Opération Tranquillité Vacances',
      'Protégez votre domicile pendant votre absence',
      `/#/services/service/psl/OperationTranquilliteVacances?date=${dateToISO(startDate)}`,
      'map/luggage',
      null
    );
  }

  get items(): AutoPromoItem[] {
    return this._items;
  }
}

export const buildAutoPromo = (
  agenda: Agenda,
  personalDataConsent: PersonalDataConsent
): AutoPromo => {
  return new AutoPromo(agenda, personalDataConsent);
};
