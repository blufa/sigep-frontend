import { http } from "@/lib/api/client";
import { PageResponse } from "@/lib/types/pagination";
import { Minutes, MinutesInput } from "@/lib/types/minutes";

export async function listMinutes(page = 0, size = 20): Promise<PageResponse<Minutes>> {
  const { data } = await http.get<PageResponse<Minutes>>("/minutes", { params: { page, size } });
  return data;
}

export async function getMinutes(id: number): Promise<Minutes> {
  const { data } = await http.get<Minutes>(`/minutes/${id}`);
  return data;
}

export async function createMinutes(input: MinutesInput): Promise<Minutes> {
  const { data } = await http.post<Minutes>("/minutes", input);
  return data;
}

export async function updateMinutes(id: number, input: MinutesInput): Promise<Minutes> {
  const { data } = await http.put<Minutes>(`/minutes/${id}`, input);
  return data;
}

export async function deleteMinutes(id: number): Promise<void> {
  await http.delete(`/minutes/${id}`);
}

/** Génère le PDF du PV et retourne une URL blob locale pour prévisualisation (voir
 * `PdfPreviewModal`) — appelant responsable de `URL.revokeObjectURL` une fois fermé. */
export async function getMinutesPdfBlobUrl(id: number): Promise<string> {
  const { data } = await http.get<Blob>(`/minutes/${id}/pdf`, { responseType: "blob" });
  return URL.createObjectURL(data);
}
