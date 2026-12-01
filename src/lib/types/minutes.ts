export interface MinutesPoint {
  titre: string;
  discussion: string;
  decision: string;
}

export interface Minutes {
  id: number;
  numero: string;
  date: string;
  debut: string;
  fin: string | null;
  objet: string;
  lieu: string | null;
  president: string | null;
  secretaire: string | null;
  presents: string[];
  absents: string[];
  points: MinutesPoint[];
  divers: string | null;
  signatureSecretaire: string | null;
  signaturePresident: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MinutesInput {
  numero: string;
  date: string;
  debut: string;
  fin?: string;
  objet: string;
  lieu?: string;
  president?: string;
  secretaire?: string;
  presents: string[];
  absents: string[];
  points: MinutesPoint[];
  divers?: string;
  signatureSecretaire?: string | null;
  signaturePresident?: string | null;
}
