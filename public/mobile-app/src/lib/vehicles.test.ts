import { describe, expect, test } from 'vitest';
import '@testing-library/jest-dom/vitest';
import type { VehicleData } from '$lib/user-data';
import {
  _getVehicles,
  _setVehicles,
  buildPendingVehicles,
  removeVehicleFromLocalStorage,
  removeVehicleFromVehiclesData,
  stringifyMap,
  unstringifyMap,
} from '$lib/vehicles';

describe('/vehicles.ts', () => {
  describe('stringifyMap', () => {
    test('should build string from Map', async () => {
      // Given
      const dataMap: Map<string, VehicleData> = new Map();
      const vehicleData: VehicleData = {
        identite_particulier: {},
        adresse_particulier: {},
        statut_rattachement: '',
        donnees_immatriculation_vehicule: {},
        caracteristiques_techniques_vehicule: {},
      } as VehicleData;
      dataMap.set('FC-123-AB', vehicleData);

      const dataString =
        '{"FC-123-AB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{},"caracteristiques_techniques_vehicule":{}}}';

      // When
      const result = stringifyMap(dataMap);

      // Then
      expect(result).toEqual(dataString);
    });
  });

  describe('unstringifyMap', () => {
    test('should build Map from string', async () => {
      // Given
      const dataString =
        '{"FC-123-AB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{},"caracteristiques_techniques_vehicule":{}}}';

      const dataMap: Map<string, VehicleData> = new Map();
      const vehicleData: VehicleData = {
        identite_particulier: {},
        adresse_particulier: {},
        statut_rattachement: '',
        donnees_immatriculation_vehicule: {},
        caracteristiques_techniques_vehicule: {},
      } as VehicleData;
      dataMap.set('FC-123-AB', vehicleData);

      // When
      const result = unstringifyMap(dataString);

      // Then
      expect(result).toEqual(dataMap);
    });
  });

  describe('_setVehicles', () => {
    test('should build Map and store Map to localStorage if has data', async () => {
      // Given
      const vehicleData1: VehicleData = {
        identite_particulier: {},
        adresse_particulier: {},
        statut_rattachement: '',
        donnees_immatriculation_vehicule: {
          numero_immatriculation: 'FC-123-AB',
          date_premiere_immatriculation: '',
          statut_location: {},
        },
        caracteristiques_techniques_vehicule: {},
      } as VehicleData;
      const vehicleData2: VehicleData = {
        identite_particulier: {},
        adresse_particulier: {},
        statut_rattachement: '',
        donnees_immatriculation_vehicule: {
          numero_immatriculation: 'TM-001-YB',
          date_premiere_immatriculation: '',
          statut_location: {},
        },
        caracteristiques_techniques_vehicule: {},
      } as VehicleData;
      const data: VehicleData[] | null | undefined = [vehicleData1, vehicleData2];

      const expectedString =
        '{"FC-123-AB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{"numero_immatriculation":"FC-123-AB","date_premiere_immatriculation":"","statut_location":{}},"caracteristiques_techniques_vehicule":{}},"TM-001-YB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{"numero_immatriculation":"TM-001-YB","date_premiere_immatriculation":"","statut_location":{}},"caracteristiques_techniques_vehicule":{}}}';

      localStorage.removeItem('user_data_vehicles');

      // When
      _setVehicles(data);

      // Then
      const result = localStorage.getItem('user_data_vehicles') || '';
      expect(result).toEqual(expectedString);
    });

    test('should not store if data is null', async () => {
      // Given
      const data: VehicleData[] | null | undefined = null;

      localStorage.removeItem('user_data_vehicles');

      // When
      _setVehicles(data);

      // Then
      const result = localStorage.getItem('user_data_vehicles') || '';
      expect(result).toEqual('');
    });

    test('should not store if data is undefined', async () => {
      // Given
      const data: VehicleData[] | null | undefined = undefined;

      localStorage.removeItem('user_data_vehicles');

      // When
      _setVehicles(data);

      // Then
      const result = localStorage.getItem('user_data_vehicles') || '';
      expect(result).toEqual('');
    });
  });

  describe('_getVehicles', () => {
    test('should build vehicles Map from localStorage if localStorage has data', async () => {
      // Given
      const dataString =
        '{"FC-123-AB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{"numero_immatriculation":"FC-123-AB","date_premiere_immatriculation":"","statut_location":{}},"caracteristiques_techniques_vehicule":{}},"TM-001-YB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{"numero_immatriculation":"TM-001-YB","date_premiere_immatriculation":"","statut_location":{}},"caracteristiques_techniques_vehicule":{}}}';
      localStorage.setItem('user_data_vehicles', dataString);

      const vehicleData1: VehicleData = {
        identite_particulier: {},
        adresse_particulier: {},
        statut_rattachement: '',
        donnees_immatriculation_vehicule: {
          numero_immatriculation: 'FC-123-AB',
          date_premiere_immatriculation: '',
          statut_location: {},
        },
        caracteristiques_techniques_vehicule: {},
      } as VehicleData;
      const vehicleData2: VehicleData = {
        identite_particulier: {},
        adresse_particulier: {},
        statut_rattachement: '',
        donnees_immatriculation_vehicule: {
          numero_immatriculation: 'TM-001-YB',
          date_premiere_immatriculation: '',
          statut_location: {},
        },
        caracteristiques_techniques_vehicule: {},
      } as VehicleData;
      const vehicles: Map<string, VehicleData> = new Map();
      vehicles.set('FC-123-AB', vehicleData1);
      vehicles.set('TM-001-YB', vehicleData2);

      // When
      const result = _getVehicles();

      // Then
      expect(result).toEqual(vehicles);
    });

    test('should return empty Map if localStorage has no data', async () => {
      // Given
      localStorage.setItem('user_data_vehicles', '{}');

      const vehicles: Map<string, VehicleData> = new Map();

      // When
      const result = _getVehicles();

      // Then
      expect(result).toEqual(vehicles);
    });
  });

  describe('removeVehicleFromLocalStorage', () => {
    test('should store empty string if localStorage has no data', async () => {
      // Given
      localStorage.removeItem('vehicles_registration_numbers');

      // When
      removeVehicleFromLocalStorage('FC-123-AB');

      // Then
      const result = localStorage.getItem('vehicles_registration_numbers') || '';
      expect(result).toEqual('');
    });

    test('should store empty string if localStorage has exactly registration_number', async () => {
      // Given
      localStorage.setItem('vehicles_registration_numbers', 'FC-123-AB');

      // When
      removeVehicleFromLocalStorage('FC-123-AB');

      // Then
      const result = localStorage.getItem('vehicles_registration_numbers') || '';
      expect(result).toEqual('');
    });

    test('should store other registration numbers if localStorage has multiple registration_numbers and expected one', async () => {
      // Given
      localStorage.setItem('vehicles_registration_numbers', 'FC-123-AB,TM-001-YB');

      // When
      removeVehicleFromLocalStorage('FC-123-AB');

      // Then
      const result = localStorage.getItem('vehicles_registration_numbers') || '';
      expect(result).toEqual('TM-001-YB');
    });

    test('should store other registration numbers if localStorage has multiple registration_numbers and not expected one', async () => {
      // Given
      localStorage.setItem('vehicles_registration_numbers', 'TM-001-YB,TM-002-KB');

      // When
      removeVehicleFromLocalStorage('FC-123-AB');

      // Then
      const result = localStorage.getItem('vehicles_registration_numbers') || '';
      expect(result).toEqual('TM-001-YB,TM-002-KB');
    });
  });

  describe('removeVehicleFromVehiclesData', () => {
    test('should remove vehicle data from localStorage if localStorage has data', async () => {
      // Given
      const dataString =
        '{"FC-123-AB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{"numero_immatriculation":"FC-123-AB","date_premiere_immatriculation":"","statut_location":{}},"caracteristiques_techniques_vehicule":{}},"TM-001-YB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{"numero_immatriculation":"TM-001-YB","date_premiere_immatriculation":"","statut_location":{}},"caracteristiques_techniques_vehicule":{}}}';
      localStorage.setItem('user_data_vehicles', dataString);

      const expectedString =
        '{"TM-001-YB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{"numero_immatriculation":"TM-001-YB","date_premiere_immatriculation":"","statut_location":{}},"caracteristiques_techniques_vehicule":{}}}';

      // When
      removeVehicleFromVehiclesData('FC-123-AB');

      // Then
      const result = localStorage.getItem('user_data_vehicles') || '';
      expect(result).toEqual(expectedString);
    });

    test('should do nothing if localStorage has no data', async () => {
      // Given
      const dataString =
        '{"TM-001-YB":{"identite_particulier":{},"adresse_particulier":{},"statut_rattachement":"","donnees_immatriculation_vehicule":{"numero_immatriculation":"TM-001-YB","date_premiere_immatriculation":"","statut_location":{}},"caracteristiques_techniques_vehicule":{}}}';
      localStorage.setItem('user_data_vehicles', dataString);

      // When
      removeVehicleFromVehiclesData('FC-123-AB');

      // Then
      const result = localStorage.getItem('user_data_vehicles') || '';
      expect(result).toEqual(dataString);
    });
  });

  describe('buildPendingVehicles', () => {
    test('should add registration number to existing pending vehicles when has existing pending vehicles', async () => {
      // When
      const result = buildPendingVehicles('TM-001-YB,TM-002-KB', 'FC-123-AB');

      // Then
      expect(result).toEqual('TM-001-YB,TM-002-KB,FC-123-AB');
    });

    test('should add registration number when has no existing pending vehicles', async () => {
      // When
      const result = buildPendingVehicles('', 'FC-123-AB');

      // Then
      expect(result).toEqual('FC-123-AB');
    });
  });
});
