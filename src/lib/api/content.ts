import { http } from "@/lib/api/client";
import {
  Article,
  ArticleInput,
  Attribution,
  AttributionInput,
  ContactSubmission,
  Document,
  DocumentInput,
  KeyFigure,
  KeyFigureInput,
  MediaItem,
  MediaItemInput,
  OrgUnit,
  OrgUnitInput,
  PageKey,
  Partner,
  PartnerInput,
  Project,
  ProjectInput,
  SitePage,
  TeamMember,
  TeamMemberInput,
} from "@/lib/types/content";

const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8085"}/api`;

/** Téléverse une image/un PDF et retourne son identifiant, à référencer depuis les autres entités
 * du module (ex. `teamMemberInput.photoAssetId`). */
export async function uploadContentAsset(file: File): Promise<number> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await http.post<{ id: number }>("/content/assets", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.id;
}

/** URL publique (sans authentification) d'un asset — utilisable directement comme `src` d'image. */
export function contentAssetUrl(assetId: number): string {
  return `${BASE_URL}/public/content/assets/${assetId}`;
}

export async function listKeyFigures(): Promise<KeyFigure[]> {
  const { data } = await http.get<KeyFigure[]>("/content/key-figures");
  return data;
}
export async function createKeyFigure(input: KeyFigureInput): Promise<KeyFigure> {
  const { data } = await http.post<KeyFigure>("/content/key-figures", input);
  return data;
}
export async function updateKeyFigure(id: number, input: KeyFigureInput): Promise<KeyFigure> {
  const { data } = await http.put<KeyFigure>(`/content/key-figures/${id}`, input);
  return data;
}
export async function deleteKeyFigure(id: number): Promise<void> {
  await http.delete(`/content/key-figures/${id}`);
}

export async function listAttributions(): Promise<Attribution[]> {
  const { data } = await http.get<Attribution[]>("/content/attributions");
  return data;
}
export async function createAttribution(input: AttributionInput): Promise<Attribution> {
  const { data } = await http.post<Attribution>("/content/attributions", input);
  return data;
}
export async function updateAttribution(id: number, input: AttributionInput): Promise<Attribution> {
  const { data } = await http.put<Attribution>(`/content/attributions/${id}`, input);
  return data;
}
export async function deleteAttribution(id: number): Promise<void> {
  await http.delete(`/content/attributions/${id}`);
}

export async function listSitePages(): Promise<SitePage[]> {
  const { data } = await http.get<SitePage[]>("/content/pages");
  return data;
}
export async function upsertSitePage(
  pageKey: PageKey,
  body: string,
  imageAssetId?: number | null,
  title?: string | null,
): Promise<SitePage> {
  const { data } = await http.put<SitePage>(`/content/pages/${pageKey}`, { title, body, imageAssetId });
  return data;
}

export async function listOrgUnits(): Promise<OrgUnit[]> {
  const { data } = await http.get<OrgUnit[]>("/content/org-units");
  return data;
}
export async function createOrgUnit(input: OrgUnitInput): Promise<OrgUnit> {
  const { data } = await http.post<OrgUnit>("/content/org-units", input);
  return data;
}
export async function updateOrgUnit(id: number, input: OrgUnitInput): Promise<OrgUnit> {
  const { data } = await http.put<OrgUnit>(`/content/org-units/${id}`, input);
  return data;
}
export async function deleteOrgUnit(id: number): Promise<void> {
  await http.delete(`/content/org-units/${id}`);
}

export async function listTeamMembers(): Promise<TeamMember[]> {
  const { data } = await http.get<TeamMember[]>("/content/team-members");
  return data;
}
export async function createTeamMember(input: TeamMemberInput): Promise<TeamMember> {
  const { data } = await http.post<TeamMember>("/content/team-members", input);
  return data;
}
export async function updateTeamMember(id: number, input: TeamMemberInput): Promise<TeamMember> {
  const { data } = await http.put<TeamMember>(`/content/team-members/${id}`, input);
  return data;
}
export async function deleteTeamMember(id: number): Promise<void> {
  await http.delete(`/content/team-members/${id}`);
}

export async function listPartners(): Promise<Partner[]> {
  const { data } = await http.get<Partner[]>("/content/partners");
  return data;
}
export async function createPartner(input: PartnerInput): Promise<Partner> {
  const { data } = await http.post<Partner>("/content/partners", input);
  return data;
}
export async function updatePartner(id: number, input: PartnerInput): Promise<Partner> {
  const { data } = await http.put<Partner>(`/content/partners/${id}`, input);
  return data;
}
export async function deletePartner(id: number): Promise<void> {
  await http.delete(`/content/partners/${id}`);
}

export async function listArticles(): Promise<Article[]> {
  const { data } = await http.get<Article[]>("/content/articles");
  return data;
}
export async function createArticle(input: ArticleInput): Promise<Article> {
  const { data } = await http.post<Article>("/content/articles", input);
  return data;
}
export async function updateArticle(id: number, input: ArticleInput): Promise<Article> {
  const { data } = await http.put<Article>(`/content/articles/${id}`, input);
  return data;
}
export async function deleteArticle(id: number): Promise<void> {
  await http.delete(`/content/articles/${id}`);
}

export async function listProjects(): Promise<Project[]> {
  const { data } = await http.get<Project[]>("/content/projects");
  return data;
}
export async function createProject(input: ProjectInput): Promise<Project> {
  const { data } = await http.post<Project>("/content/projects", input);
  return data;
}
export async function updateProject(id: number, input: ProjectInput): Promise<Project> {
  const { data } = await http.put<Project>(`/content/projects/${id}`, input);
  return data;
}
export async function deleteProject(id: number): Promise<void> {
  await http.delete(`/content/projects/${id}`);
}

export async function listDocuments(): Promise<Document[]> {
  const { data } = await http.get<Document[]>("/content/documents");
  return data;
}
export async function createDocument(input: DocumentInput): Promise<Document> {
  const { data } = await http.post<Document>("/content/documents", input);
  return data;
}
export async function updateDocument(id: number, input: DocumentInput): Promise<Document> {
  const { data } = await http.put<Document>(`/content/documents/${id}`, input);
  return data;
}
export async function deleteDocument(id: number): Promise<void> {
  await http.delete(`/content/documents/${id}`);
}

export async function listMediaItems(): Promise<MediaItem[]> {
  const { data } = await http.get<MediaItem[]>("/content/media-items");
  return data;
}
export async function createMediaItem(input: MediaItemInput): Promise<MediaItem> {
  const { data } = await http.post<MediaItem>("/content/media-items", input);
  return data;
}
export async function updateMediaItem(id: number, input: MediaItemInput): Promise<MediaItem> {
  const { data } = await http.put<MediaItem>(`/content/media-items/${id}`, input);
  return data;
}
export async function deleteMediaItem(id: number): Promise<void> {
  await http.delete(`/content/media-items/${id}`);
}

export async function listContactSubmissions(): Promise<ContactSubmission[]> {
  const { data } = await http.get<ContactSubmission[]>("/content/contact-submissions");
  return data;
}
export async function deleteContactSubmission(id: number): Promise<void> {
  await http.delete(`/content/contact-submissions/${id}`);
}
