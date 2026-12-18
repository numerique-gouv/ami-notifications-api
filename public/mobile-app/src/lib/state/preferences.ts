import type { Address as AddressType } from '$lib/address';
import { Address, zones } from '$lib/address';
import type { Item as AgendaItem } from '$lib/agenda';
import type { APIAgendaItem } from '$lib/api-agenda';
import { Mairie, type Origin as MairieOrigin } from '$lib/mairie';
import { trackZone } from '$lib/matomo';
import type { ToggleTag } from '$lib/types/components/toggletag';

export type ZoneInfo = {
  zone: string;
  tags: ToggleTag[];
  selected: boolean;
};

type PreferencesJSON = {
  _zones: string[];
  _addresses: AddressType[];
  _themes: string[];
  _mairies?: Mairie[];
};

export class Preferences {
  constructor(
    private _zones: string[],
    private _addresses: AddressType[],
    private _themes: string[],
    private _mairies?: Mairie[]
  ) {}

  static fromJSON(
    json: Preferences | PreferencesJSON,
    address: AddressType | undefined
  ): Preferences {
    if (json instanceof Preferences) {
      return json;
    }
    const mairies = json._mairies?.map((mairie) => Mairie.fromJSON(mairie)) || [];
    if (json._mairies === undefined && address !== undefined) {
      // legacy & incomplete data, init mairies with user address if defined
      mairies.push(new Mairie(address, 'user_address'));
    }
    return new Preferences(
      json._zones || [],
      json._addresses.map((address) => Address.fromJSON(address)) || [],
      json._themes || [],
      mairies
    );
  }

  get zones(): string[] {
    return this._zones;
  }

  get addresses(): AddressType[] {
    return this._addresses;
  }

  get themes(): string[] {
    return this._themes;
  }

  get mairies(): Mairie[] {
    return this._mairies || [];
  }

  static getDefault(userAddress: AddressType | undefined): Preferences {
    const defaultZones = ['Zone A', 'Zone B', 'Zone C', 'Corse'];

    if (userAddress === undefined) {
      return new Preferences(defaultZones, [], [], []);
    }

    const defaultMairies = [new Mairie(userAddress, 'user_address')];

    const userZone = userAddress.zone;

    if (defaultZones.includes(userZone)) {
      return new Preferences(defaultZones, [], [], defaultMairies);
    }

    return new Preferences([userZone], [], [], defaultMairies);
  }

  isSchoolHolidayConcernedByZones(holiday: APIAgendaItem): boolean {
    if (!holiday.zones.length || !this._zones.length) {
      return false;
    }
    if (!this._zones.filter((value) => holiday.zones.includes(value)).length) {
      return false;
    }
    return true;
  }

  getSchoolHolidayDescription(
    holiday: APIAgendaItem,
    userAddress: AddressType | undefined
  ): string {
    if (!holiday.zones.length || !this._zones) {
      return '';
    }
    const matchingZones = this._zones.filter((value) => holiday.zones.includes(value));
    if (!matchingZones.length) {
      return '';
    }

    if (matchingZones.length === this._zones.length) {
      // holiday zones match all user preferences
      return '';
    }

    const zonesDict: Record<string, string[]> = {};
    matchingZones.forEach((zone) => {
      zonesDict[zone] = [];
      // add user address in corresponding zone
      if (userAddress !== undefined) {
        if (zone === userAddress.zone) {
          zonesDict[zone].push(
            `${userAddress.city} (${userAddress.departement})\u00A0🏠`
          );
        }
      }
      // add cities in preferences in corresponding zones
      this._addresses.forEach((address) => {
        if (zone !== address.zone) {
          return;
        }
        zonesDict[zone].push(`${address.city} (${address.departement})`);
      });
    });

    const result: string[] = [];
    matchingZones.forEach((zone) => {
      const zoneInfo: string[] = [zone];
      const cities: string[] = [];
      zonesDict[zone].sort();
      zonesDict[zone].forEach((city) => {
        cities.push(city);
      });
      if (cities.length) {
        zoneInfo.push(`<strong>${cities.join(', ')}</strong>`);
      }
      result.push(zoneInfo.join('&nbsp;: '));
    });
    return result.join(', ');
  }

  isAgendaItemConcernedByThemes(item: AgendaItem): boolean {
    if (!item.kinds.length) {
      return false;
    }
    if (!this._themes.length) {
      return true;
    }
    if (
      !this._themes.filter((value) => (item.kinds as string[]).includes(value)).length
    ) {
      return false;
    }
    return true;
  }

  addZone(zone: string) {
    if (this._zones.includes(zone)) {
      return;
    }
    this._zones.push(zone);
    trackZone(zone, true);
  }

  removeZone(zone: string) {
    if (!this._zones.includes(zone)) {
      return;
    }
    this._zones = this._zones.filter((value) => zone !== value);
    trackZone(zone, false);
  }

  addAddress(address: AddressType) {
    if (
      this._addresses.filter(
        (value) =>
          `${address.city} (${address.departement})` ===
          `${value.city} (${value.departement})`
      ).length
    ) {
      return;
    }
    this._addresses.push(address);
    this.addZone(address.zone);
  }

  removeAddress(address: AddressType) {
    this._addresses = this._addresses.filter(
      (value) =>
        `${address.city} (${address.departement})` !==
        `${value.city} (${value.departement})`
    );
  }

  clearAddresses() {
    this._addresses = [];
  }

  addTheme(theme: string) {
    if (this._themes.includes(theme)) {
      return;
    }
    this._themes.push(theme);
  }

  removeTheme(theme: string) {
    if (!this._themes.includes(theme)) {
      return;
    }
    this._themes = this._themes.filter((value) => theme !== value);
  }

  clearThemes() {
    this._themes = [];
  }

  addMairie(address: AddressType, origin: MairieOrigin) {
    if (origin === 'user_address') {
      // remove hypothetical matching manual mairie
      this.removeMairie(address, 'manual');
    }
    if (
      this.mairies.filter((mairie) => mairie.address.citycode === address.citycode)
        .length
    ) {
      return;
    }
    this.mairies.push(new Mairie(address, origin));
  }

  removeMairie(address: AddressType, origin: MairieOrigin) {
    this._mairies = this.mairies.filter(
      (mairie) =>
        mairie.address.citycode !== address.citycode || mairie.origin !== origin
    );
  }

  getZoneInfos(userAddress: AddressType | undefined): ZoneInfo[] {
    const result: ZoneInfo[] = [];
    const addresses = this._addresses.map((address) => {
      return {
        id: `city-${address.idBAN}`,
        zone: address.zone,
        label: `${address.city} (${address.departement})`,
      };
    });
    addresses.sort((a, b) => a.label.localeCompare(b.label, 'fr'));
    zones.forEach((zone) => {
      const selected = this._zones.includes(zone.label);
      const tags: ToggleTag[] = [];
      if (userAddress?.zone === zone.label) {
        tags.push({
          id: `user-address-${userAddress.idBAN}`,
          label: `${userAddress.city} (${userAddress.departement})\u00A0🏠`,
          removable: false,
        });
      }
      addresses.forEach((a) => {
        if (a.zone === zone.label) {
          tags.push({
            id: a.id,
            label: a.label,
            removable: true,
          });
        }
      });
      result.push({ zone: zone.label, tags: tags, selected: selected });
    });
    return result;
  }
}
