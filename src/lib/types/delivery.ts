export type DeliveryStatus = "EN_TRANSIT" | "CONFIRMEE" | "ECART_SIGNALE";

export interface DeliveryLine {
  id: number;
  itemId: number;
  itemName: string;
  itemUnit: string | null;
  quantityShipped: number;
  quantityReceived: number | null;
}

export interface Delivery {
  id: number;
  numero: string;
  warehouseId: number;
  warehouseName: string;
  destinationName: string;
  destinationContact: string | null;
  destinationPhone: string | null;
  status: DeliveryStatus;
  confirmationToken: string;
  publicUrl: string;
  signatureReceptionnaire: string | null;
  recipientName: string | null;
  discrepancyNote: string | null;
  packageCount: number;
  lines: DeliveryLine[];
  createdAt: string;
  confirmedAt: string | null;
}

export interface DeliveryLineInput {
  itemId: number;
  quantityShipped: number;
}

export interface DeliveryInput {
  warehouseId: number;
  destinationName: string;
  destinationContact?: string;
  destinationPhone?: string;
  packageCount?: number;
  lines: DeliveryLineInput[];
}

export interface ReceivedLineInput {
  lineId: number;
  quantityReceived: number;
}

export interface ConfirmDeliveryInput {
  recipientName: string;
  signatureReceptionnaire: string;
  receivedLines: ReceivedLineInput[];
  discrepancyNote?: string;
}
