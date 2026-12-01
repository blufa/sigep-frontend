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
  city: string | null;
  email: string | null;
  /** Titre professionnel/académique (ex. "Architecte") — distinct du poste occupé, affiché sur la
   * carte de visite. */
  profession: string | null;
  active: boolean;
}

export interface EmployeeInput {
  matricule: string;
  lastName: string;
  firstName: string;
  hierarchie: string;
  genre: Genre;
  positionId: number | null;
  phone: string;
  city: string;
  email: string;
  profession: string;
  active: boolean;
}
