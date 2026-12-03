"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import dayjs from "dayjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { PageHeader } from "@/components/layout/page-header";
import {
  createStockItem,
  createStockMovement,
  createWarehouse,
  listStockItems,
  listStockMovements,
  listWarehouses,
  updateStockItem,
  updateWarehouse,
} from "@/lib/api/stock";
import { extractErrorMessage } from "@/lib/api/client";
import { StockItem, StockItemCategory, Warehouse } from "@/lib/types/stock";

const CATEGORY_LABEL: Record<StockItemCategory, string> = {
  TABLE_BANC: "Table-banc",
  MANUEL: "Manuel",
  KIT: "Kit",
  AUTRE: "Autre",
};

type Tab = "items" | "warehouses" | "movements";

export default function StockPage() {
  const [tab, setTab] = useState<Tab>("items");

  return (
    <div>
      <PageHeader
        title="Gestion des stocks"
        description="Articles, entrepôts et mouvements d'entrée/sortie — base du suivi de distribution des équipements."
      />

      <div className="mb-6 flex gap-2">
        <Button variant={tab === "items" ? "primary" : "outline"} size="sm" onClick={() => setTab("items")}>
          Articles
        </Button>
        <Button variant={tab === "warehouses" ? "primary" : "outline"} size="sm" onClick={() => setTab("warehouses")}>
          Entrepôts
        </Button>
        <Button variant={tab === "movements" ? "primary" : "outline"} size="sm" onClick={() => setTab("movements")}>
          Mouvements
        </Button>
      </div>

      {tab === "items" ? <ItemsTab /> : null}
      {tab === "warehouses" ? <WarehousesTab /> : null}
      {tab === "movements" ? <MovementsTab /> : null}
    </div>
  );
}

const itemSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  category: z.enum(["TABLE_BANC", "MANUEL", "KIT", "AUTRE"]),
  unit: z.string(),
  active: z.boolean(),
});
type ItemFormValues = z.infer<typeof itemSchema>;

function ItemsTab() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<StockItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["stock-items", page],
    queryFn: () => listStockItems(page, 20),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: { name: "", category: "AUTRE", unit: "", active: true },
  });

  const mutation = useMutation({
    mutationFn: (values: ItemFormValues) => (editing ? updateStockItem(editing.id, values) : createStockItem(values)),
    onSuccess: () => {
      toast.success(editing ? "Article mis à jour" : "Article créé");
      queryClient.invalidateQueries({ queryKey: ["stock-items"] });
      setShowForm(false);
      setEditing(null);
      reset({ name: "", category: "AUTRE", unit: "", active: true });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  function openCreate() {
    setEditing(null);
    reset({ name: "", category: "AUTRE", unit: "", active: true });
    setShowForm(true);
  }

  function openEdit(item: StockItem) {
    setEditing(item);
    reset({ name: item.name, category: item.category, unit: item.unit ?? "", active: item.active });
    setShowForm(true);
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
          {showForm ? "Fermer" : "Nouvel article"}
        </Button>
      </div>

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier l'article" : "Nouvel article"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => mutation.mutate(values))}
              className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
            >
              <div>
                <Label htmlFor="item-name">Nom</Label>
                <Input id="item-name" {...register("name")} placeholder="Ex. Table-banc 2 places" />
                {errors.name ? <p className="mt-1 text-xs text-error-500">{errors.name.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="item-category">Catégorie</Label>
                <Select id="item-category" {...register("category")}>
                  <option value="TABLE_BANC">Table-banc</option>
                  <option value="MANUEL">Manuel</option>
                  <option value="KIT">Kit</option>
                  <option value="AUTRE">Autre</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="item-unit">Unité</Label>
                <Input id="item-unit" {...register("unit")} placeholder="Ex. unité, carton…" />
              </div>
              <div className="flex items-center gap-2">
                <input id="item-active" type="checkbox" {...register("active")} className="h-4 w-4" />
                <Label htmlFor="item-active" className="mb-0">Actif</Label>
              </div>
              <div className="flex gap-2 sm:col-span-4">
                <Button type="submit" disabled={isSubmitting}>
                  Enregistrer
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Annuler
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800">
              <TableRow>
                {["Nom", "Catégorie", "Unité", "Statut", ""].map((label) => (
                  <TableCell
                    key={label}
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400"
                  >
                    {label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="px-5 py-4 text-sm text-gray-500">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : null}
              {data?.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{item.name}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {CATEGORY_LABEL[item.category]}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{item.unit ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge label={item.active ? "Actif" : "Inactif"} tone={item.active ? "success" : "neutral"} />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                      Modifier
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="px-5 py-4 text-sm text-gray-500">
                    Aucun article enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
        {data ? (
          <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalItems} onPageChange={setPage} />
        ) : null}
      </Card>
    </div>
  );
}

const warehouseSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  location: z.string(),
  active: z.boolean(),
});
type WarehouseFormValues = z.infer<typeof warehouseSchema>;

function WarehousesTab() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["warehouses", page],
    queryFn: () => listWarehouses(page, 20),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<WarehouseFormValues>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: { name: "", location: "", active: true },
  });

  const mutation = useMutation({
    mutationFn: (values: WarehouseFormValues) =>
      editing ? updateWarehouse(editing.id, values) : createWarehouse(values),
    onSuccess: () => {
      toast.success(editing ? "Entrepôt mis à jour" : "Entrepôt créé");
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      setShowForm(false);
      setEditing(null);
      reset({ name: "", location: "", active: true });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  function openCreate() {
    setEditing(null);
    reset({ name: "", location: "", active: true });
    setShowForm(true);
  }

  function openEdit(warehouse: Warehouse) {
    setEditing(warehouse);
    reset({ name: warehouse.name, location: warehouse.location ?? "", active: warehouse.active });
    setShowForm(true);
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
          {showForm ? "Fermer" : "Nouvel entrepôt"}
        </Button>
      </div>

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier l'entrepôt" : "Nouvel entrepôt"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => mutation.mutate(values))}
              className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
            >
              <div>
                <Label htmlFor="warehouse-name">Nom</Label>
                <Input id="warehouse-name" {...register("name")} placeholder="Ex. Entrepôt central Conakry" />
                {errors.name ? <p className="mt-1 text-xs text-error-500">{errors.name.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="warehouse-location">Localisation</Label>
                <Input id="warehouse-location" {...register("location")} />
              </div>
              <div className="flex items-center gap-2">
                <input id="warehouse-active" type="checkbox" {...register("active")} className="h-4 w-4" />
                <Label htmlFor="warehouse-active" className="mb-0">Actif</Label>
              </div>
              <div className="flex gap-2 sm:col-span-3">
                <Button type="submit" disabled={isSubmitting}>
                  Enregistrer
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Annuler
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800">
              <TableRow>
                {["Nom", "Localisation", "Statut", ""].map((label) => (
                  <TableCell
                    key={label}
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400"
                  >
                    {label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="px-5 py-4 text-sm text-gray-500">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : null}
              {data?.items.map((warehouse) => (
                <TableRow key={warehouse.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{warehouse.name}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {warehouse.location ?? "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge label={warehouse.active ? "Actif" : "Inactif"} tone={warehouse.active ? "success" : "neutral"} />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <Button variant="outline" size="sm" onClick={() => openEdit(warehouse)}>
                      Modifier
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="px-5 py-4 text-sm text-gray-500">
                    Aucun entrepôt enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
        {data ? (
          <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalItems} onPageChange={setPage} />
        ) : null}
      </Card>
    </div>
  );
}

const movementSchema = z.object({
  warehouseId: z.string().min(1, "L'entrepôt est requis"),
  itemId: z.string().min(1, "L'article est requis"),
  direction: z.enum(["ENTREE", "SORTIE"]),
  quantity: z.string().min(1, "La quantité est requise"),
  movementDate: z.string().min(1, "La date est requise"),
  reference: z.string().optional(),
  note: z.string().optional(),
});
type MovementFormValues = z.infer<typeof movementSchema>;

function MovementsTab() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["stock-movements", page],
    queryFn: () => listStockMovements({ page, size: 20 }),
  });

  const { data: items } = useQuery({
    queryKey: ["stock-items", "all"],
    queryFn: () => listStockItems(0, 200),
  });

  const { data: warehouses } = useQuery({
    queryKey: ["warehouses", "all"],
    queryFn: () => listWarehouses(0, 200),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      warehouseId: "",
      itemId: "",
      direction: "ENTREE",
      quantity: "1",
      movementDate: dayjs().format("YYYY-MM-DD"),
      reference: "",
      note: "",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: MovementFormValues) =>
      createStockMovement({
        warehouseId: Number(values.warehouseId),
        itemId: Number(values.itemId),
        direction: values.direction,
        quantity: Number(values.quantity),
        movementDate: values.movementDate,
        reference: values.reference || undefined,
        note: values.note || undefined,
      }),
    onSuccess: () => {
      toast.success("Mouvement enregistré");
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      setShowForm(false);
      reset({
        warehouseId: "",
        itemId: "",
        direction: "ENTREE",
        quantity: "1",
        movementDate: dayjs().format("YYYY-MM-DD"),
        reference: "",
        note: "",
      });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement du mouvement")),
  });

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setShowForm((current) => !current)}>
          {showForm ? "Fermer" : "Nouveau mouvement"}
        </Button>
      </div>

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Nouveau mouvement</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => mutation.mutate(values))}
              className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-4 sm:items-end"
            >
              <div>
                <Label htmlFor="movement-warehouse">Entrepôt</Label>
                <Select id="movement-warehouse" {...register("warehouseId")}>
                  <option value="">Sélectionner…</option>
                  {(warehouses?.items ?? []).map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </Select>
                {errors.warehouseId ? <p className="mt-1 text-xs text-error-500">{errors.warehouseId.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="movement-item">Article</Label>
                <Select id="movement-item" {...register("itemId")}>
                  <option value="">Sélectionner…</option>
                  {(items?.items ?? []).map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </Select>
                {errors.itemId ? <p className="mt-1 text-xs text-error-500">{errors.itemId.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="movement-direction">Sens</Label>
                <Select id="movement-direction" {...register("direction")}>
                  <option value="ENTREE">Entrée</option>
                  <option value="SORTIE">Sortie</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="movement-quantity">Quantité</Label>
                <Input id="movement-quantity" type="number" min={1} {...register("quantity")} />
                {errors.quantity ? <p className="mt-1 text-xs text-error-500">{errors.quantity.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="movement-date">Date</Label>
                <Input id="movement-date" type="date" {...register("movementDate")} />
                {errors.movementDate ? <p className="mt-1 text-xs text-error-500">{errors.movementDate.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="movement-reference">Référence (optionnel)</Label>
                <Input id="movement-reference" {...register("reference")} placeholder="Ex. bon de commande n°…" />
              </div>
              <div className="sm:col-span-3 lg:col-span-4">
                <Label htmlFor="movement-note">Note (optionnel)</Label>
                <Input id="movement-note" {...register("note")} />
              </div>
              <div className="flex gap-2 sm:col-span-3 lg:col-span-4">
                <Button type="submit" disabled={isSubmitting}>
                  Enregistrer
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Annuler
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800">
              <TableRow>
                {["Date", "Article", "Entrepôt", "Sens", "Quantité", "Référence"].map((label) => (
                  <TableCell
                    key={label}
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400"
                  >
                    {label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-4 text-sm text-gray-500">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : null}
              {data?.items.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {dayjs(movement.movementDate).format("DD/MM/YYYY")}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{movement.itemName}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{movement.warehouseName}</TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge
                      label={movement.direction === "ENTREE" ? "Entrée" : "Sortie"}
                      tone={movement.direction === "ENTREE" ? "success" : "danger"}
                    />
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {movement.quantity} {movement.itemUnit ?? ""}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {movement.reference ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-4 text-sm text-gray-500">
                    Aucun mouvement enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
        {data ? (
          <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalItems} onPageChange={setPage} />
        ) : null}
      </Card>
    </div>
  );
}
