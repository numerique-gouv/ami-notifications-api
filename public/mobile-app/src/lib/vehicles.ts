import type { VehicleData } from '$lib/user-data';

export const stringifyMap = (dataMap: Map<string, VehicleData>): string => {
  const obj = Object.fromEntries(dataMap);
  return JSON.stringify(obj);
};

export const unstringifyMap = (dataString: string): Map<string, VehicleData> => {
  const obj = JSON.parse(dataString) as Record<string, VehicleData>;
  return new Map(Object.entries(obj));
};

export const _setVehicles = (data: VehicleData[] | null | undefined) => {
  if (data) {
    const vehicles: Map<string, VehicleData> = new Map();
    data.forEach((item) => {
      vehicles.set(item.donnees_immatriculation_vehicule.numero_immatriculation, item);
    });
    localStorage.setItem('user_data_vehicles', stringifyMap(vehicles));
  }
};

export const _getVehicles = (): Map<string, VehicleData> => {
  const storedVehicles = localStorage.getItem('user_data_vehicles') || '{}';
  return unstringifyMap(storedVehicles);
};

export const removeVehicleFromLocalStorage = (registration_number: string) => {
  let vehicles_registration_numbers =
    localStorage.getItem('vehicles_registration_numbers') || '';
  vehicles_registration_numbers = vehicles_registration_numbers.replace(
    `${registration_number},`,
    ''
  );
  vehicles_registration_numbers = vehicles_registration_numbers.replace(
    registration_number,
    ''
  );
  localStorage.setItem('vehicles_registration_numbers', vehicles_registration_numbers);
};

export const removeVehicleFromVehiclesData = (registration_number: string) => {
  const vehiclesData: Map<string, VehicleData> = _getVehicles();
  vehiclesData.delete(registration_number);
  localStorage.setItem('user_data_vehicles', stringifyMap(vehiclesData));
};

export const buildPendingVehicles = (
  vehicles_registration_numbers: string,
  pending_vehicle: string
): string => {
  return vehicles_registration_numbers.length > 0
    ? `${vehicles_registration_numbers},${pending_vehicle}`
    : pending_vehicle;
};
