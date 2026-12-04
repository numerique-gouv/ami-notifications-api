import {
  PUBLIC_API_GEO_CITY_QUERY_BASE_URL,
  PUBLIC_API_GEO_CITY_QUERY_ENDPOINT,
  PUBLIC_API_GEO_COUNTRY_QUERY_BASE_URL,
  PUBLIC_API_GEO_COUNTRY_QUERY_ENDPOINT,
} from '$env/static/public';
import type { Address as AddressType } from '$lib/address';
import { Address } from '$lib/address';
import { callBAN } from '$lib/addressesFromBAN';
import type { Item as AgendaItem } from '$lib/agenda';
import type { APIAgendaItem } from '$lib/api-agenda';
import * as auth from '$lib/auth';
import { emit } from '$lib/bridges/nativeBridge';
import { franceConnectLogout, parseJwt } from '$lib/france-connect';
import { disableNotificationsAtLogout } from '$lib/notifications';
import { Preferences, type ZoneInfo } from '$lib/state/preferences';
import * as telemetry from '$lib/telemetry';
import type {
  FoyerData as FoyerDataType, VehicleData, VehiclesData,
  VehiclesData as VehiclesDataType,
} from '$lib/user-data';
import { formatShortDate } from '$lib/utils';

export type DataOrigin = 'user' | 'france-connect' | 'api-particulier' | 'cleared';

type DataDetail = {
  origin?: DataOrigin;
  lastUpdate?: Date;
};

export type DataDetails = {
  address: DataDetail;
  preferred_username: DataDetail;
  email: DataDetail;
};

export type UserInfo = {
  sub: string;
  gender: string;
  birthdate: string;
  birthcountry: string;
  birthplace?: string;
  given_name: string;
  given_name_array: string[];
  family_name: string;
  preferred_username?: string;
  email: string;
  aud: string;
  exp: number;
  iat: number;
  iss: string;
};

export type UserIdentity = {
  gender: string;
  birthdate: string;
  birthcountry?: string;
  birthplace?: string;
  given_name: string;
  family_name: string;
  preferred_username?: string | null;
  email: string;
  address?: AddressType;
  dataDetails: DataDetails;
  preferences: Preferences;
  hasPersonalization: boolean;
};

export class UserStore {
  connected: User | null = $state(null);

  async login(userinfo: UserInfo): Promise<User> {
    if (!userinfo) {
      throw new Error('No userinfo provided');
    }
    this.connected = await this.buildConnectedAttribute(userinfo);
    await telemetry.setGlobalScope();
    telemetry.trace('login');
    emit('user_logged_in', userinfo);
    return this.connected;
  }

  private async buildConnectedAttribute(userinfo: UserInfo): Promise<User> {
    this.connected = new User(userinfo);
    await this.connected.updateIdentity();
    return this.connected;
  }

  private resetConnected() {
    localStorage.clear();
    this.connected = null;
  }

  async cleanUser(onUserAction?: boolean) {
    this.resetConnected();
    await auth.logout(onUserAction);
  }

  async logout(onUserAction?: boolean) {
    const id_token_hint = localStorage.getItem('id_token') || '';

    telemetry.trace('logout');

    await disableNotificationsAtLogout();

    // Logout from AMI first: https://github.com/numerique-gouv/ami-notifications-api/issues/132
    await this.cleanUser(onUserAction);

    // And now logout from FC
    if (id_token_hint) {
      await franceConnectLogout(id_token_hint);
    }

    emit('user_logged_out');
  }

  async buildUser() {
    const userData = localStorage.getItem('user_data') || '';
    console.log('Checking if user is logged in', userData);
    if (userData !== '') {
      const userinfo: UserInfo = parseJwt(userData);
      console.log('User is logged in', userinfo);
      await this.login(userinfo);
    } else {
      this.resetConnected();
    }
  }

  getHasWorkingPasskey(): boolean {
    return localStorage.getItem('user_has_working_passkey') === 'true';
  }

  setHasWorkingPasskey() {
    localStorage.setItem('user_has_working_passkey', 'true');
  }

  unsetHasWorkingPasskey() {
    localStorage.removeItem('user_has_working_passkey');
  }

  getHasSuggestPasskeyCreationToday(): boolean {
    const date = localStorage.getItem('user_last_passkey_suggestion') || null;
    if (date === null) {
      return false;
    }
    if (new Date().toLocaleDateString() === new Date(date).toLocaleDateString()) {
      return true;
    }
    return false;
  }

  setLastPasskeyCreationSuggestion() {
    localStorage.setItem('user_last_passkey_suggestion', new Date().toString());
  }
}

export class User {
  private _pivot: UserInfo = $state() as UserInfo;
  private _identity: UserIdentity = $state() as UserIdentity;

  constructor(userinfo: UserInfo) {
    this._pivot = userinfo;
    // Load stored values that might have been updated by the user
    const storedIdentity = localStorage.getItem('user_identity') || '{}';
    const parsedIdentity = JSON.parse(storedIdentity);

    this._identity = {
      gender: this._pivot.gender,
      birthdate: this.formatBirthdate(this._pivot.birthdate),
      birthplace: parsedIdentity?.birthplace,
      birthcountry: parsedIdentity?.birthcountry,
      given_name: parsedIdentity?.given_name || this._pivot.given_name,
      family_name: this._pivot.family_name,
      preferred_username:
        parsedIdentity?.preferred_username || this._pivot.preferred_username,
      email: parsedIdentity?.email || this._pivot.email,
      address: parsedIdentity?.address,
      dataDetails: parsedIdentity?.dataDetails || {},
      preferences: parsedIdentity?.preferences,
      hasPersonalization: parsedIdentity?.hasPersonalization || false,
    };
    if (this._identity.address) {
      this._identity.address = Address.fromJSON(this._identity.address);
    }
    this._identity.dataDetails = {
      address: this._identity.dataDetails.address || {},
      preferred_username: this._identity.dataDetails.preferred_username || {},
      email: this._identity.dataDetails.email || {},
    };
    if (this._identity.preferences) {
      this._identity.preferences = Preferences.fromJSON(this._identity.preferences);
    }
  }

  get pivot() {
    return this._pivot;
  }

  get identity() {
    return this._identity;
  }

  setPreferredUsername(preferred_username: string) {
    if (preferred_username) {
      this._identity.preferred_username = preferred_username;
      this._identity.dataDetails.preferred_username.origin = 'user';
      this._identity.hasPersonalization = true;
    } else {
      delete this._identity.preferred_username;
      this._identity.dataDetails.preferred_username.origin = 'cleared';
    }
    this._identity.dataDetails.preferred_username.lastUpdate = new Date();
    localStorage.setItem('user_identity', JSON.stringify(this.identity));
  }

  setEmail(email: string) {
    if (email) {
      this._identity.email = email;
      this._identity.dataDetails.email.origin = 'user';
      this._identity.dataDetails.email.lastUpdate = new Date();
      this._identity.hasPersonalization = true;
      localStorage.setItem('user_identity', JSON.stringify(this.identity));
    }
  }

  setAddress(address: AddressType | undefined, origin?: DataOrigin) {
    if (address) {
      this._identity.address = address;
      this._identity.dataDetails.address.origin = origin || 'user';
      if (origin !== 'api-particulier') {
        this._identity.hasPersonalization = true;
      }
    } else {
      delete this._identity.address;
      this._identity.dataDetails.address.origin = 'cleared';
    }
    this._identity.dataDetails.address.lastUpdate = new Date();
    localStorage.setItem('user_identity', JSON.stringify(this.identity));
  }

  async setAddressFromAPIParticulier() {
    const encoded_address =
      localStorage.getItem('user_api_particulier_encoded_address') || '';
    if (encoded_address === '') {
      return;
    }
    try {
      const decoded_address = JSON.parse(atob(encoded_address));
      const numero_libelle_voie = decoded_address.numero_libelle_voie || '';
      const lieu_dit = decoded_address.lieu_dit || '';
      const code_postal_ville = decoded_address.code_postal_ville || '';
      const inputValue = String(
        `${numero_libelle_voie} ${lieu_dit} ${code_postal_ville}`
      )
        .replace(/\s+/g, ' ')
        .trim();
      if (inputValue === '') {
        return;
      }
      const response = await callBAN(inputValue);
      if (response.errorCode) {
        return;
      }
      if (!response.results || !response.results.length) {
        return;
      }
      const first_result = response.results[0];
      const city = first_result.city;
      const context = first_result.context;
      const idBAN = first_result.id;
      const label = first_result.label;
      const name = first_result.name;
      const postcode = first_result.postcode;
      const citycode = first_result.citycode;
      const address = new Address(
        city,
        context,
        idBAN,
        label,
        name,
        postcode,
        citycode
      );
      this.setAddress(address, 'api-particulier');
    } catch (error) {
      console.error(error);
    }
  }

  setHasPersonalization() {
    this._identity.hasPersonalization = true;
    localStorage.setItem('user_identity', JSON.stringify(this.identity));
  }

  get hasPersonalization(): boolean {
    return this._identity.hasPersonalization === true;
  }

  setPreferences(preferences: Preferences, isDefault?: boolean) {
    this._identity.preferences = preferences;
    if (!isDefault) {
      this._identity.hasPersonalization = true;
    }
    localStorage.setItem('user_identity', JSON.stringify(this.identity));
  }

  isSchoolHolidayConcernedByPreferencesZones(holiday: APIAgendaItem): boolean {
    return this._identity.preferences.isSchoolHolidayConcernedByZones(holiday);
  }

  getSchoolHolidayDescriptionFromPreferences(holiday: APIAgendaItem): string {
    return this._identity.preferences.getSchoolHolidayDescription(
      holiday,
      this._identity.address
    );
  }

  getZoneInfosFromPreferences(): ZoneInfo[] {
    return this._identity.preferences.getZoneInfos(this._identity.address);
  }

  isAgendaItemConcernedByPreferencesThemes(item: AgendaItem): boolean {
    return this._identity.preferences.isAgendaItemConcernedByThemes(item);
  }

  formatBirthdate(birthdate: string) {
    return formatShortDate(birthdate);
  }

  async updateIdentity() {
    if (!this._identity.birthplace && this._pivot.birthplace) {
      try {
        const birthplaceResponse = await fetch(
          `${PUBLIC_API_GEO_CITY_QUERY_BASE_URL}${PUBLIC_API_GEO_CITY_QUERY_ENDPOINT.replace('{birthplace}', this._pivot.birthplace)}`
        );
        const birthplaceJson = await birthplaceResponse.json();
        const birthplace = `${birthplaceJson.nom} (${this._pivot.birthplace.toString().slice(0, 2)})`;
        this._identity.birthplace = birthplace;
      } catch {}
    }
    if (!this._identity.birthcountry && this._pivot.birthcountry) {
      try {
        const birthcountryResponse = await fetch(
          `${PUBLIC_API_GEO_COUNTRY_QUERY_BASE_URL}${PUBLIC_API_GEO_COUNTRY_QUERY_ENDPOINT}${this._pivot.birthcountry}`
        );
        const birthcountryJson = await birthcountryResponse.json();
        const birthcountry = birthcountryJson?.data[0]?.LIBCOG;
        this._identity.birthcountry = birthcountry;
      } catch {}
    }
    if (!this._identity.dataDetails.address.origin) {
      await this.setAddressFromAPIParticulier();
    }
    if (!this._identity.dataDetails.preferred_username.origin) {
      this._identity.dataDetails.preferred_username.origin = 'france-connect';
    }
    if (!this._identity.dataDetails.email.origin) {
      this._identity.dataDetails.email.origin = 'france-connect';
    }
    if (!this._identity.preferences) {
      this.setPreferences(Preferences.getDefault(this._identity.address), true);
    }
  }

  getFirstName(): string {
    if (this._pivot.given_name_array.length) {
      return this._pivot.given_name_array[0];
    }
    return '';
  }

  getFullName(): string {
    return `${this._pivot.given_name} ${this._pivot.preferred_username || this._pivot.family_name}`;
  }

  getInitial(): string {
    const firstName = this.getFirstName();
    if (firstName.length) {
      return firstName.substring(0, 1);
    }
    return '';
  }

  setFoyer(data: FoyerDataType | null) {
    localStorage.setItem('user_data_foyer', JSON.stringify(data));
  }

  getFoyer(): FoyerDataType | null | undefined {
    const storedFoyer = localStorage.getItem('user_data_foyer') || '';
    if (storedFoyer === '') {
      return undefined;
    }
    if (storedFoyer === 'null') {
      return null;
    }
    return <FoyerDataType>JSON.parse(storedFoyer);
  }

  setVehicles(data: VehiclesDataType | null | undefined) {
    let vehicles: Map<string, VehicleData> = new Map();
    data?.map((item) => {
      vehicles.set(item["donnees_immatriculation_vehicule"]["numero_immatriculation"], item);
    });
    console.log("setVehicles vehicles", vehicles);

    const obj = Object.fromEntries(vehicles);
    const serialized = JSON.stringify(obj);
    // console.log("setVehicles serialized", serialized);

    localStorage.setItem('user_data_vehicles', serialized);
  }

  updateVehicles(vehicles: Map<string, VehicleData> | null | undefined) {
    console.log("updateVehicles vehicles", vehicles);

    const obj = Object.fromEntries(vehicles);
    const serialized = JSON.stringify(obj);
    // console.log("updateVehicles serialized", serialized);

    localStorage.setItem('user_data_vehicles', serialized);
  }

  getVehicles(): Map<string, VehicleData> | null | undefined {
    console.log('getVehicles');

    const storedVehicles = localStorage.getItem('user_data_vehicles') || '{}';

    const vehiclesObject = JSON.parse(storedVehicles) as Record<string, VehicleData>;
    const userVehicles: Map<string, VehicleData> = new Map(
      Object.entries(vehiclesObject)
    );
    if (storedVehicles === '') {
      return undefined;
    }
    if (storedVehicles === 'null') {
      return null;
    }
    return userVehicles;
  }
}

export const userStore = new UserStore();
