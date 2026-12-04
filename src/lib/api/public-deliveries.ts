import { publicHttp } from "@/lib/api/public";
import { ConfirmDeliveryInput, Delivery } from "@/lib/types/delivery";

/** Consultation/confirmation d'un bon de livraison par le directeur d'école destinataire, sans
 * compte SIGEP — sécurisé uniquement par le jeton porté par le QR du bon (voir `publicHttp`,
 * jamais d'en-tête d'authentification). */
export async function getDeliveryByToken(token: string): Promise<Delivery> {
  const { data } = await publicHttp.get<Delivery>(`/public/deliveries/${token}`);
  return data;
}

export async function confirmDelivery(token: string, input: ConfirmDeliveryInput): Promise<Delivery> {
  const { data } = await publicHttp.post<Delivery>(`/public/deliveries/${token}/confirm`, input);
  return data;
}
