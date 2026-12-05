export interface KeyFigure {
  id: number;
  label: string;
  value: string;
  sortOrder: number;
}

export interface KeyFigureInput {
  label: string;
  value: string;
  sortOrder: number;
}

export interface Attribution {
  id: number;
  title: string;
  description: string;
  keyPoints: string[];
  sortOrder: number;
}

export interface AttributionInput {
  title: string;
  description: string;
  keyPoints: string[];
  sortOrder: number;
}

export type PageKey =
  | "ACCUEIL_HERO"
  | "ACCUEIL_QUI_SOMMES_NOUS"
  | "ACCUEIL_MESSAGE_DIRECTEUR"
  | "A_PROPOS_HISTORIQUE"
  | "VISION"
  | "ENGAGEMENT"
  | "A_PROPOS_MESSAGE_DIRECTEUR"
  | "INFRASTRUCTURES_INTRO"
  | "EQUIPEMENTS_INTRO"
  | "MAINTENANCE_INTRO"
  | "CONTACT_INFOS";

/** Clés qui affichent un titre éditable (voir SitePage.title) — les autres gardent un titre fixe
 * côté site vitrine (ex. "Historique et contexte de création"). */
export const PAGE_KEYS_WITH_TITLE: PageKey[] = ["ACCUEIL_HERO"];

export const PAGE_KEY_LABELS: Record<PageKey, string> = {
  ACCUEIL_HERO: "Accueil — Bandeau principal",
  ACCUEIL_QUI_SOMMES_NOUS: "Accueil — Qui sommes-nous",
  ACCUEIL_MESSAGE_DIRECTEUR: "Accueil — Message du directeur",
  A_PROPOS_HISTORIQUE: "À propos — Historique",
  VISION: "Notre vision (Accueil + À propos)",
  ENGAGEMENT: "Notre engagement (Accueil + À propos)",
  A_PROPOS_MESSAGE_DIRECTEUR: "À propos — Message du directeur",
  INFRASTRUCTURES_INTRO: "Infrastructures scolaires — Introduction",
  EQUIPEMENTS_INTRO: "Équipements scolaires — Introduction",
  MAINTENANCE_INTRO: "Maintenance — Introduction",
  CONTACT_INFOS: "Contact — Informations",
};

export interface SitePage {
  pageKey: PageKey;
  title: string | null;
  body: string;
  imageAssetId: number | null;
}

export interface OrgUnit {
  id: number;
  name: string;
  type: string | null;
  attributions: string | null;
  parentId: number | null;
  sortOrder: number;
}

export interface OrgUnitInput {
  name: string;
  type?: string;
  attributions?: string;
  parentId?: number | null;
  sortOrder: number;
}

export interface TeamMember {
  id: number;
  name: string;
  role: string | null;
  photoAssetId: number | null;
  quote: string | null;
  sortOrder: number;
}

export interface TeamMemberInput {
  name: string;
  role?: string;
  photoAssetId?: number | null;
  quote?: string;
  sortOrder: number;
}

export interface Partner {
  id: number;
  name: string;
  logoAssetId: number | null;
  sortOrder: number;
}

export interface PartnerInput {
  name: string;
  logoAssetId?: number | null;
  sortOrder: number;
}

export interface Article {
  id: number;
  title: string;
  slug: string;
  category: string | null;
  excerpt: string | null;
  body: string | null;
  coverAssetId: number | null;
  publishedAt: string | null;
  published: boolean;
}

export interface ArticleInput {
  title: string;
  slug: string;
  category?: string;
  excerpt?: string;
  body?: string;
  coverAssetId?: number | null;
  publishedAt?: string | null;
  published: boolean;
}

export type ProjectStatus = "PROGRAMME" | "EN_COURS" | "ACHEVE";

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PROGRAMME: "Programmé",
  EN_COURS: "En cours",
  ACHEVE: "Achevé",
};

export interface Project {
  id: number;
  title: string;
  category: string | null;
  region: string | null;
  status: ProjectStatus;
  description: string | null;
  beforePhotoAssetId: number | null;
  afterPhotoAssetId: number | null;
  funding: string | null;
  contractor: string | null;
  beneficiaries: string | null;
  location: string | null;
  sortOrder: number;
}

export interface ProjectInput {
  title: string;
  category?: string;
  region?: string;
  status: ProjectStatus;
  description?: string;
  beforePhotoAssetId?: number | null;
  afterPhotoAssetId?: number | null;
  funding?: string;
  contractor?: string;
  beneficiaries?: string;
  location?: string;
  sortOrder: number;
}

export interface Document {
  id: number;
  title: string;
  category: string | null;
  fileAssetId: number;
  publishedAt: string | null;
}

export interface DocumentInput {
  title: string;
  category?: string;
  fileAssetId: number;
  publishedAt?: string | null;
}

export type MediaType = "PHOTO" | "VIDEO";

export interface MediaItem {
  id: number;
  title: string;
  category: string | null;
  type: MediaType;
  assetId: number | null;
  videoUrl: string | null;
  sortOrder: number;
}

export interface MediaItemInput {
  title: string;
  category?: string;
  type: MediaType;
  assetId?: number | null;
  videoUrl?: string;
  sortOrder: number;
}

export interface ContactSubmission {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  message: string | null;
  receivedAt: string;
}
