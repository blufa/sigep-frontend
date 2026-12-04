import { http } from "@/lib/api/client";
import { PageResponse } from "@/lib/types/pagination";
import { StockItem, StockItemInput, StockMovement, StockMovementInput, Warehouse, WarehouseInput } from "@/lib/types/stock";

export async function listStockItems(page = 0, size = 50): Promise<PageResponse<StockItem>> {
  const { data } = await http.get<PageResponse<StockItem>>("/stock-items", { params: { page, size } });
  return data;
}

export async function createStockItem(input: StockItemInput): Promise<StockItem> {
  const { data } = await http.post<StockItem>("/stock-items", input);
  return data;
}

export async function updateStockItem(id: number, input: StockItemInput): Promise<StockItem> {
  const { data } = await http.put<StockItem>(`/stock-items/${id}`, input);
  return data;
}

export async function deleteStockItem(id: number): Promise<void> {
  await http.delete(`/stock-items/${id}`);
}

/** Étiquette QR permanente d'un article, à imprimer et coller en entrepôt — retourne une URL blob
 * locale pour prévisualisation (voir `PdfPreviewModal`), appelant responsable de
 * `URL.revokeObjectURL` une fois fermé. */
export async function getStockItemLabelPdfBlobUrl(itemId: number): Promise<string> {
  const { data } = await http.get<Blob>(`/stock-items/${itemId}/label`, { responseType: "blob" });
  return URL.createObjectURL(data);
}

/** Même étiquette, planche A4 (grille) pour plusieurs articles à la fois. */
export async function getStockItemLabelSheetPdfBlobUrl(itemIds: number[]): Promise<string> {
  const { data } = await http.post<Blob>("/stock-items/labels/sheet", { itemIds }, { responseType: "blob" });
  return URL.createObjectURL(data);
}

export async function listWarehouses(page = 0, size = 50): Promise<PageResponse<Warehouse>> {
  const { data } = await http.get<PageResponse<Warehouse>>("/warehouses", { params: { page, size } });
  return data;
}

export async function createWarehouse(input: WarehouseInput): Promise<Warehouse> {
  const { data } = await http.post<Warehouse>("/warehouses", input);
  return data;
}

export async function updateWarehouse(id: number, input: WarehouseInput): Promise<Warehouse> {
  const { data } = await http.put<Warehouse>(`/warehouses/${id}`, input);
  return data;
}

export async function deleteWarehouse(id: number): Promise<void> {
  await http.delete(`/warehouses/${id}`);
}

export async function listStockMovements(
  params: { itemId?: number; warehouseId?: number; page?: number; size?: number } = {},
): Promise<PageResponse<StockMovement>> {
  const { data } = await http.get<PageResponse<StockMovement>>("/stock-movements", {
    params: { page: 0, size: 20, ...params },
  });
  return data;
}

export async function createStockMovement(input: StockMovementInput): Promise<StockMovement> {
  const { data } = await http.post<StockMovement>("/stock-movements", input);
  return data;
}

export async function getCurrentStock(itemId: number, warehouseId?: number): Promise<number> {
  const { data } = await http.get<number>("/stock-movements/current-stock", { params: { itemId, warehouseId } });
  return data;
}

export async function deleteStockMovement(id: number): Promise<void> {
  await http.delete(`/stock-movements/${id}`);
}
