import { http } from "@/lib/api/client";
import { PageResponse } from "@/lib/types/pagination";
import { DeliveryRecipient, DeliveryRecipientInput } from "@/lib/types/recipients";

export async function listDeliveryRecipients(page = 0, size = 50): Promise<PageResponse<DeliveryRecipient>> {
  const { data } = await http.get<PageResponse<DeliveryRecipient>>("/delivery-recipients", { params: { page, size } });
  return data;
}

export async function createDeliveryRecipient(input: DeliveryRecipientInput): Promise<DeliveryRecipient> {
  const { data } = await http.post<DeliveryRecipient>("/delivery-recipients", input);
  return data;
}

export async function updateDeliveryRecipient(id: number, input: DeliveryRecipientInput): Promise<DeliveryRecipient> {
  const { data } = await http.put<DeliveryRecipient>(`/delivery-recipients/${id}`, input);
  return data;
}

export async function deleteDeliveryRecipient(id: number): Promise<void> {
  await http.delete(`/delivery-recipients/${id}`);
}
