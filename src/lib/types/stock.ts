export interface StockItem {
  id: number;
  name: string;
  category: string;
  unit: string | null;
  packageLabel: string | null;
  packageQuantity: number | null;
  active: boolean;
}

export interface StockItemInput {
  name: string;
  category: string;
  unit: string;
  packageLabel?: string;
  packageQuantity?: number;
  active: boolean;
}

export interface Warehouse {
  id: number;
  name: string;
  location: string | null;
  active: boolean;
}

export interface InitialStockLine {
  itemId: number;
  quantity: number;
}

export interface WarehouseInput {
  name: string;
  location: string;
  active: boolean;
  initialStock?: InitialStockLine[];
}

export type MovementDirection = "ENTREE" | "SORTIE";

export interface StockMovement {
  id: number;
  warehouseId: number;
  warehouseName: string;
  itemId: number;
  itemName: string;
  itemUnit: string | null;
  direction: MovementDirection;
  quantity: number;
  movementDate: string;
  reference: string | null;
  note: string | null;
  createdAt: string;
}

export interface StockMovementInput {
  warehouseId: number;
  itemId: number;
  direction: MovementDirection;
  quantity: number;
  movementDate: string;
  reference?: string;
  note?: string;
}
