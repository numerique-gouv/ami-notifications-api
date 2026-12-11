import type { Address as AddressType } from '$lib/address';
import { Address, zones } from '$lib/address';
import type { Item as AgendaItem } from '$lib/agenda';
import type { APIAgendaItem } from '$lib/api-agenda';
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
  _universes: string[];
};

export class Preferences {
  constructor(
    private _zones: string[],
    private _addresses: AddressType[],
    private _themes: string[],
    private _universes: string[]
  ) {}

  static fromJSON(json: Preferences | PreferencesJSON): Preferences {
    if (json instanceof Preferences) {
      return json;
    }
    return new Preferences(
      json._zones || [],
      json._addresses.map((address) => Address.fromJSON(address)) || [],
      json._themes || [],
      json._universes || []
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

  get universes(): string[] {
    return this._universes;
  }

  static getDefault(userAddress: AddressType | undefined): Preferences {
    const defaultZones = ['Zone A', 'Zone B', 'Zone C', 'Corse'];
    const defaultPreferences = new Preferences(defaultZones, [], [], []);

    if (userAddress === undefined) {
      return defaultPreferences;
    }

    const userZone = userAddress.zone;

    if (defaultZones.includes(userZone)) {
      return defaultPreferences;
    }

    return new Preferences([userZone], [], [], []);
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

  addUniverse(universe: string) {
    if (this._universes.includes(universe)) {
      return;
    }
    this._universes.push(universe);
  }

  removeUniverse(universe: string) {
    if (!this._universes.includes(universe)) {
      return;
    }
    this._universes = this._universes.filter((value) => universe !== value);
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
