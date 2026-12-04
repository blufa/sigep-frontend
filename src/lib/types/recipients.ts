export interface DeliveryRecipient {
  id: number;
  name: string;
  type: string | null;
  location: string | null;
  contactName: string | null;
  contactPhone: string | null;
  active: boolean;
}

export interface DeliveryRecipientInput {
  name: string;
  type?: string;
  location?: string;
  contactName?: string;
  contactPhone?: string;
  active: boolean;
}
