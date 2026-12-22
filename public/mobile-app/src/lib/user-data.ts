type FoyerAdresseData = {
  code_postal_ville: string;
  complement_information?: string | null;
  complement_information_geographique?: string | null;
  destinataire?: string | null;
  lieu_dit?: string | null;
  numero_libelle_voie: string;
  pays: string;
};

type FoyerPersonData = {
  nom_naissance: string;
  nom_usage?: string | null;
  prenoms: string;
  date_naissance: string;
  sexe: string;
};

type FoyerQuotientFamilialData = {
  annee: number;
  annee_calcul: number;
  fournisseur: string;
  mois: number;
  mois_calcul: number;
  valeur: number;
};

export type FoyerData = {
  adresse?: FoyerAdresseData;
  allocataires?: FoyerPersonData[];
  enfants?: FoyerPersonData[];
  quotient_familial?: FoyerQuotientFamilialData;
  timestamp?: string;
};

type VehicleCodeLabelData = {
  code: string | null;
  label: string | null;
};

type VehicleCaracteristiquesTechniquesData = {
  marque: string | null;
  type_variante_version: string | null;
  denomination_commerciale: string | null;
  masse_charge_maximale: number | null;
  categorie_vehicule: VehicleCodeLabelData;
  genre_national: VehicleCodeLabelData;
  cylindree: number;
  type_carburant: VehicleCodeLabelData;
  taux_co2: number;
  classe_environnementale: VehicleCodeLabelData;
};

type VehicleDonneesImmatriculationData = {
  numero_immatriculation: string;
  date_premiere_immatriculation: string;
  statut_location: VehicleCodeLabelData;
};

type VehicleAdresseData = {
  complement_information: string | null;
  num_voie: string;
  type_voie: string;
  libelle_voie: string;
  code_postal_ville: string;
  libelle_commune: string;
  lieu_dit: string | null;
  etage_escalier_appartement: string | null;
  extension: string | null;
  pays: string;
};

type VehicleIdentiteData = {
  nom: string;
  prenom: string;
  sexe_etat_civil: string;
  annee_date_naissance: number;
  mois_date_naissance: number;
  jour_date_naissance: number;
  code_departement_naissance: string;
};

export type VehicleData = {
  identite_particulier: VehicleIdentiteData;
  adresse_particulier: VehicleAdresseData;
  statut_rattachement: string;
  donnees_immatriculation_vehicule: VehicleDonneesImmatriculationData;
  caracteristiques_techniques_vehicule: VehicleCaracteristiquesTechniquesData;
};

export type VehiclesData = {
  vehicles: VehicleData[];
};
