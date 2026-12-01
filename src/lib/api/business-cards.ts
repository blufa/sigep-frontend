import { http } from "@/lib/api/client";

/** Génère le PDF (recto+verso) de la carte de visite d'un employé et retourne une URL blob locale —
 * pour prévisualisation dans un <iframe> (voir PdfPreviewModal), appelant responsable de
 * `URL.revokeObjectURL` une fois fermé. */
export async function getBusinessCardPdfBlobUrl(employeeId: number): Promise<string> {
  const { data } = await http.get<Blob>(`/employees/${employeeId}/business-card`, { responseType: "blob" });
  return URL.createObjectURL(data);
}

/** Même PDF, planche A4 (2 colonnes x 5 lignes) pour plusieurs employés. */
export async function getBusinessCardSheetPdfBlobUrl(employeeIds: number[]): Promise<string> {
  const { data } = await http.post<Blob>(
    "/business-cards/sheet",
    { employeeIds },
    { responseType: "blob" },
  );
  return URL.createObjectURL(data);
}
