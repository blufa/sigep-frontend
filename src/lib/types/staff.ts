export type Genre = "HOMME" | "FEMME";

export interface Position {
  id: number;
  title: string;
  code: string;
  active: boolean;
}

export interface PositionInput {
  title: string;
  code: string;
  active: boolean;
}

export interface Employee {
  id: number;
  matricule: string;
  lastName: string;
  firstName: string;
  hierarchie: string | null;
  genre: Genre;
  positionId: number | null;
  phone: string | null;
  /** Second numéro (ex. fixe/bureau) — affiché sur une 2e ligne TÉL. de la carte de visite. */
  phone2: string | null;
  city: string | null;
  email: string | null;
  /** Titre professionnel/académique (ex. "Architecte") — distinct du poste occupé, affiché sur la
   * carte de visite. */
  profession: string | null;
  active: boolean;
  /** Exclu du SMS automatique d'absence (ex. agent de terrain régulièrement hors bureau). */
  absenceSmsExcluded: boolean;
}

export interface EmployeeInput {
  matricule: string;
  lastName: string;
  firstName: string;
  hierarchie: string;
  genre: Genre;
  positionId: number | null;
  phone: string;
  phone2: string;
  city: string;
  email: string;
  profession: string;
  active: boolean;
  absenceSmsExcluded: boolean;
}
