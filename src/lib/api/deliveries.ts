import { http } from "@/lib/api/client";
import { PageResponse } from "@/lib/types/pagination";
import { Delivery, DeliveryInput, DeliveryStatus } from "@/lib/types/delivery";

export async function listDeliveries(
  params: { status?: DeliveryStatus; page?: number; size?: number } = {},
): Promise<PageResponse<Delivery>> {
  const { data } = await http.get<PageResponse<Delivery>>("/deliveries", { params: { page: 0, size: 20, ...params } });
  return data;
}

export async function getDelivery(id: number): Promise<Delivery> {
  const { data } = await http.get<Delivery>(`/deliveries/${id}`);
  return data;
}

export async function createDelivery(input: DeliveryInput): Promise<Delivery> {
  const { data } = await http.post<Delivery>("/deliveries", input);
  return data;
}

/** Génère le PDF du bon et retourne une URL blob locale pour prévisualisation (voir
 * `PdfPreviewModal`) — appelant responsable de `URL.revokeObjectURL` une fois fermé. */
export async function getDeliveryPdfBlobUrl(id: number): Promise<string> {
  const { data } = await http.get<Blob>(`/deliveries/${id}/pdf`, { responseType: "blob" });
  return URL.createObjectURL(data);
}
