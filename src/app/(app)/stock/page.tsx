"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import dayjs from "dayjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SelectSearch } from "@/components/ui/select-search";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { PdfPreviewModal } from "@/components/ui/pdf-preview-modal";
import {
  createStockItem,
  createStockMovement,
  createWarehouse,
  deleteStockItem,
  deleteStockMovement,
  deleteWarehouse,
  getStockItemLabelPdfBlobUrl,
  getStockItemLabelSheetPdfBlobUrl,
  listStockItems,
  listStockMovements,
  listWarehouses,
  updateStockItem,
  updateWarehouse,
} from "@/lib/api/stock";
import { extractErrorMessage } from "@/lib/api/client";
import { InitialStockLine, StockItem, StockMovement, Warehouse } from "@/lib/types/stock";

type Tab = "items" | "warehouses" | "movements";

export default function StockPage() {
  return (
    <Suspense fallback={null}>
      <StockPageContent />
    </Suspense>
  );
}

function StockPageContent() {
  const searchParams = useSearchParams();
  const moveItemId = searchParams.get("moveItemId") ?? undefined;
  const [tab, setTab] = useState<Tab>(moveItemId ? "movements" : "items");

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
      {tab === "movements" ? <MovementsTab initialItemId={moveItemId} /> : null}
    </div>
  );
}

const itemSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  category: z.string().min(1, "La catégorie est requise"),
  unit: z.string(),
  packageLabel: z.string().optional(),
  packageQuantity: z.string().optional(),
  active: z.boolean(),
});
type ItemFormValues = z.infer<typeof itemSchema>;

const ITEM_DEFAULTS: ItemFormValues = {
  name: "",
  category: "",
  unit: "",
  packageLabel: "",
  packageQuantity: "",
  active: true,
};

function ItemsTab() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<StockItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(0);
  const [itemToDelete, setItemToDelete] = useState<StockItem | null>(null);
  const [checkedIds, setCheckedIds] = useState<number[]>([]);
  const [labelPdfUrl, setLabelPdfUrl] = useState<string | null>(null);
  const [isLabelPreviewOpen, setIsLabelPreviewOpen] = useState(false);
  const [isLoadingLabels, setIsLoadingLabels] = useState(false);

  function toggleChecked(id: number) {
    setCheckedIds((current) => (current.includes(id) ? current.filter((v) => v !== id) : [...current, id]));
  }

  async function handlePrintLabels() {
    if (checkedIds.length === 0) return;
    setIsLabelPreviewOpen(true);
    setIsLoadingLabels(true);
    try {
      const url =
        checkedIds.length === 1
          ? await getStockItemLabelPdfBlobUrl(checkedIds[0])
          : await getStockItemLabelSheetPdfBlobUrl(checkedIds);
      setLabelPdfUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return url;
      });
    } catch (error) {
      toast.error(extractErrorMessage(error, "Impossible de générer les étiquettes"));
      setIsLabelPreviewOpen(false);
    } finally {
      setIsLoadingLabels(false);
    }
  }

  function handleDownloadLabels() {
    if (!labelPdfUrl) return;
    const link = document.createElement("a");
    link.href = labelPdfUrl;
    link.download = checkedIds.length === 1 ? "etiquette-article.pdf" : "planche-etiquettes-articles.pdf";
    link.click();
  }

  const { data, isLoading } = useQuery({
    queryKey: ["stock-items", page],
    queryFn: () => listStockItems(page, 20),
  });

  // Catégorie/unité/conditionnement déjà utilisés ailleurs, proposés en options d'une liste
  // déroulante qui accepte aussi une nouvelle valeur (champs restés du texte libre côté backend).
  const { data: allItems } = useQuery({
    queryKey: ["stock-items", "all"],
    queryFn: () => listStockItems(0, 500),
  });
  const categoryOptions = useMemo(
    () => [...new Set((allItems?.items ?? []).map((i) => i.category).filter(Boolean))].map((c) => ({ value: c, label: c })),
    [allItems],
  );
  const unitOptions = useMemo(
    () =>
      [...new Set((allItems?.items ?? []).map((i) => i.unit).filter((u): u is string => !!u))].map((u) => ({
        value: u,
        label: u,
      })),
    [allItems],
  );
  const packageLabelOptions = useMemo(
    () =>
      [...new Set((allItems?.items ?? []).map((i) => i.packageLabel).filter((p): p is string => !!p))].map((p) => ({
        value: p,
        label: p,
      })),
    [allItems],
  );

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: ITEM_DEFAULTS,
  });

  const mutation = useMutation({
    mutationFn: (values: ItemFormValues) => {
      const input = {
        name: values.name,
        category: values.category,
        unit: values.unit,
        packageLabel: values.packageLabel || undefined,
        packageQuantity: values.packageQuantity ? Number(values.packageQuantity) : undefined,
        active: values.active,
      };
      return editing ? updateStockItem(editing.id, input) : createStockItem(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Article mis à jour" : "Article créé");
      queryClient.invalidateQueries({ queryKey: ["stock-items"] });
      setShowForm(false);
      setEditing(null);
      reset(ITEM_DEFAULTS);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteStockItem,
    onSuccess: () => {
      toast.success("Article supprimé");
      queryClient.invalidateQueries({ queryKey: ["stock-items"] });
      setItemToDelete(null);
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error, "Échec de la suppression"));
      setItemToDelete(null);
    },
  });

  function openCreate() {
    setEditing(null);
    reset(ITEM_DEFAULTS);
    setShowForm(true);
  }

  function openEdit(item: StockItem) {
    setEditing(item);
    reset({
      name: item.name,
      category: item.category,
      unit: item.unit ?? "",
      packageLabel: item.packageLabel ?? "",
      packageQuantity: item.packageQuantity ? String(item.packageQuantity) : "",
      active: item.active,
    });
    setShowForm(true);
  }

  return (
    <div>
      <div className="mb-4 flex justify-end gap-2">
        <Button variant="outline" onClick={handlePrintLabels} disabled={checkedIds.length === 0}>
          Étiquettes QR ({checkedIds.length})
        </Button>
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
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <SelectSearch
                      id="item-category"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Rechercher ou créer une catégorie…"
                      options={categoryOptions}
                      allowCreate
                    />
                  )}
                />
                {errors.category ? <p className="mt-1 text-xs text-error-500">{errors.category.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="item-unit">Unité de compte</Label>
                <Controller
                  control={control}
                  name="unit"
                  render={({ field }) => (
                    <SelectSearch
                      id="item-unit"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Rechercher ou créer une unité…"
                      options={unitOptions}
                      allowCreate
                    />
                  )}
                />
                <p className="mt-1 text-xs text-gray-400">
                  Ce dans quoi on compte l&apos;article (pas une quantité) — affiché après le nombre dans les mouvements.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input id="item-active" type="checkbox" {...register("active")} className="h-4 w-4" />
                <Label htmlFor="item-active" className="mb-0">Actif</Label>
              </div>
              <div>
                <Label htmlFor="item-package-label">Conditionnement (optionnel)</Label>
                <Controller
                  control={control}
                  name="packageLabel"
                  render={({ field }) => (
                    <SelectSearch
                      id="item-package-label"
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      placeholder="Rechercher ou créer un conditionnement…"
                      options={packageLabelOptions}
                      allowCreate
                    />
                  )}
                />
                <p className="mt-1 text-xs text-gray-400">Si l&apos;article arrive groupé (ex. en cartons).</p>
              </div>
              <div>
                <Label htmlFor="item-package-quantity">Quantité par conditionnement</Label>
                <Input
                  id="item-package-quantity"
                  type="number"
                  min={1}
                  {...register("packageQuantity")}
                  placeholder="Ex. 20"
                />
                <p className="mt-1 text-xs text-gray-400">Nombre d&apos;unités dans un carton, si connu.</p>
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
                {["", "Nom", "Catégorie", "Unité", "Conditionnement", "Statut", ""].map((label, i) => (
                  <TableCell
                    key={i}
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
                  <TableCell colSpan={7} className="px-5 py-4 text-sm text-gray-500">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : null}
              {data?.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="px-5 py-4">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={checkedIds.includes(item.id)}
                      onChange={() => toggleChecked(item.id)}
                    />
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{item.name}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{item.category}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{item.unit ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {item.packageLabel ? `${item.packageQuantity ?? "?"} / ${item.packageLabel}` : "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge label={item.active ? "Actif" : "Inactif"} tone={item.active ? "success" : "neutral"} />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setItemToDelete(item)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-5 py-4 text-sm text-gray-500">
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

      <ConfirmDialog
        isOpen={itemToDelete !== null}
        title="Supprimer cet article ?"
        description={
          itemToDelete
            ? `"${itemToDelete.name}" sera définitivement supprimé. Si des mouvements ou bons de livraison lui sont liés, la suppression sera refusée — désactivez-le plutôt dans ce cas.`
            : undefined
        }
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => itemToDelete && deleteMutation.mutate(itemToDelete.id)}
        onCancel={() => setItemToDelete(null)}
      />

      <PdfPreviewModal
        isOpen={isLabelPreviewOpen}
        onClose={() => setIsLabelPreviewOpen(false)}
        pdfUrl={isLoadingLabels ? null : labelPdfUrl}
        title={checkedIds.length === 1 ? "Étiquette article" : "Planche d'étiquettes articles"}
        onDownload={handleDownloadLabels}
      />
    </div>
  );
}

const warehouseSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  location: z.string(),
  active: z.boolean(),
});
type WarehouseFormValues = z.infer<typeof warehouseSchema>;

const emptyInitialStockLine: InitialStockLine = { itemId: 0, quantity: 1 };

function WarehousesTab() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(0);
  const [warehouseToDelete, setWarehouseToDelete] = useState<Warehouse | null>(null);
  const [initialStockLines, setInitialStockLines] = useState<InitialStockLine[]>([{ ...emptyInitialStockLine }]);

  const { data, isLoading } = useQuery({
    queryKey: ["warehouses", page],
    queryFn: () => listWarehouses(page, 20),
  });

  // Pour le choix des articles du stock initial — uniquement à la création (pas en modification).
  const { data: items } = useQuery({
    queryKey: ["stock-items", "all"],
    queryFn: () => listStockItems(0, 200),
  });

  function addInitialStockLine() {
    setInitialStockLines((current) => [...current, { ...emptyInitialStockLine }]);
  }

  function removeInitialStockLine(index: number) {
    setInitialStockLines((current) => current.filter((_, i) => i !== index));
  }

  function updateInitialStockLine(index: number, field: keyof InitialStockLine, value: number) {
    setInitialStockLines((current) => current.map((line, i) => (i === index ? { ...line, [field]: value } : line)));
  }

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
      editing
        ? updateWarehouse(editing.id, values)
        : createWarehouse({ ...values, initialStock: initialStockLines.filter((l) => l.itemId > 0 && l.quantity > 0) }),
    onSuccess: () => {
      toast.success(editing ? "Entrepôt mis à jour" : "Entrepôt créé");
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      setShowForm(false);
      setEditing(null);
      reset({ name: "", location: "", active: true });
      setInitialStockLines([{ ...emptyInitialStockLine }]);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWarehouse,
    onSuccess: () => {
      toast.success("Entrepôt supprimé");
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      setWarehouseToDelete(null);
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error, "Échec de la suppression"));
      setWarehouseToDelete(null);
    },
  });

  function openCreate() {
    setEditing(null);
    reset({ name: "", location: "", active: true });
    setInitialStockLines([{ ...emptyInitialStockLine }]);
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

              {!editing ? (
                <div className="sm:col-span-3">
                  <div className="mb-2 flex items-center justify-between">
                    <Label className="mb-0">Stock initial (optionnel)</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addInitialStockLine}>
                      + Ajouter une ligne
                    </Button>
                  </div>
                  <p className="mb-2 text-xs text-gray-400">
                    Articles déjà présents dans cet entrepôt — génère un mouvement d&apos;entrée
                    &quot;Stock initial&quot; par ligne, équivalent à un inventaire de départ.
                  </p>
                  <div className="space-y-2">
                    {initialStockLines.map((line, index) => (
                      <div key={index} className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200 p-3 sm:grid-cols-5 sm:items-end dark:border-gray-800">
                        <div className="sm:col-span-3">
                          <SelectSearch
                            value={line.itemId ? String(line.itemId) : ""}
                            onChange={(value) => updateInitialStockLine(index, "itemId", Number(value))}
                            placeholder="Rechercher un article…"
                            options={(items?.items ?? []).map((item) => ({ value: String(item.id), label: item.name }))}
                          />
                        </div>
                        <div>
                          <Input
                            type="number"
                            min={1}
                            value={line.quantity}
                            onChange={(e) => updateInitialStockLine(index, "quantity", Number(e.target.value))}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeInitialStockLine(index)}
                          title="Supprimer"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-gray-300 text-error-500 hover:bg-gray-100"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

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
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(warehouse)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setWarehouseToDelete(warehouse)}>
                        Supprimer
                      </Button>
                    </div>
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

      <ConfirmDialog
        isOpen={warehouseToDelete !== null}
        title="Supprimer cet entrepôt ?"
        description={
          warehouseToDelete
            ? `"${warehouseToDelete.name}" sera définitivement supprimé. Si des mouvements ou bons de livraison lui sont liés, la suppression sera refusée — désactivez-le plutôt dans ce cas.`
            : undefined
        }
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => warehouseToDelete && deleteMutation.mutate(warehouseToDelete.id)}
        onCancel={() => setWarehouseToDelete(null)}
      />
    </div>
  );
}

const movementSchema = z.object({
  warehouseId: z.string().min(1, "L'entrepôt est requis"),
  itemId: z.string().min(1, "L'article est requis"),
  direction: z.enum(["ENTREE", "SORTIE"]),
  packageCount: z.string().optional(),
  quantity: z.string().min(1, "La quantité est requise"),
  movementDate: z.string().min(1, "La date est requise"),
  reference: z.string().optional(),
  note: z.string().optional(),
});
type MovementFormValues = z.infer<typeof movementSchema>;

const MOVEMENT_DEFAULTS: MovementFormValues = {
  warehouseId: "",
  itemId: "",
  direction: "ENTREE",
  packageCount: "",
  quantity: "1",
  movementDate: dayjs().format("YYYY-MM-DD"),
  reference: "",
  note: "",
};

function MovementsTab({ initialItemId }: { initialItemId?: string }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(!!initialItemId);
  const [page, setPage] = useState(0);
  const [movementToDelete, setMovementToDelete] = useState<StockMovement | null>(null);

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
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: { ...MOVEMENT_DEFAULTS, itemId: initialItemId ?? "" },
  });

  // Ouvert via le lien permanent d'une étiquette QR article (voir StockItemLabelPdfGenerator) —
  // l'article scanné doit être pré-sélectionné dès que la liste est chargée.
  useEffect(() => {
    if (initialItemId) {
      setValue("itemId", initialItemId);
    }
  }, [initialItemId, setValue]);

  const selectedItemId = watch("itemId");
  const packageCount = watch("packageCount");
  const selectedItem = (items?.items ?? []).find((i) => String(i.id) === selectedItemId);

  // Quand l'article a un conditionnement connu (ex. 20 manuels/carton), on calcule la quantité
  // totale à partir du nombre de cartons saisi, plutôt que de laisser taper "3 cartons" dans un
  // champ numérique — origine du bug de saisie signalé ("20 3 cartons").
  function applyPackageCount(value: string) {
    setValue("packageCount", value);
    if (selectedItem?.packageQuantity && value) {
      setValue("quantity", String(Number(value) * selectedItem.packageQuantity));
    }
  }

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
      reset(MOVEMENT_DEFAULTS);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement du mouvement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteStockMovement,
    onSuccess: () => {
      toast.success("Mouvement supprimé");
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      setMovementToDelete(null);
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error, "Échec de la suppression"));
      setMovementToDelete(null);
    },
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
                <Controller
                  control={control}
                  name="warehouseId"
                  render={({ field }) => (
                    <SelectSearch
                      id="movement-warehouse"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Rechercher un entrepôt…"
                      options={(warehouses?.items ?? []).map((w) => ({ value: String(w.id), label: w.name }))}
                    />
                  )}
                />
                {errors.warehouseId ? <p className="mt-1 text-xs text-error-500">{errors.warehouseId.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="movement-item">Article</Label>
                <Controller
                  control={control}
                  name="itemId"
                  render={({ field }) => (
                    <SelectSearch
                      id="movement-item"
                      value={field.value}
                      onChange={(value) => {
                        field.onChange(value);
                        setValue("packageCount", "");
                      }}
                      placeholder="Rechercher un article…"
                      options={(items?.items ?? []).map((i) => ({ value: String(i.id), label: i.name }))}
                    />
                  )}
                />
                {errors.itemId ? <p className="mt-1 text-xs text-error-500">{errors.itemId.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="movement-direction">Sens</Label>
                <Select id="movement-direction" {...register("direction")}>
                  <option value="ENTREE">Entrée</option>
                  <option value="SORTIE">Sortie</option>
                </Select>
              </div>
              {selectedItem?.packageLabel && selectedItem.packageQuantity ? (
                <div>
                  <Label htmlFor="movement-package-count">Nombre de {selectedItem.packageLabel}s</Label>
                  <Input
                    id="movement-package-count"
                    type="number"
                    min={1}
                    value={packageCount}
                    onChange={(e) => applyPackageCount(e.target.value)}
                    placeholder={`1 ${selectedItem.packageLabel} = ${selectedItem.packageQuantity} ${selectedItem.unit ?? ""}`}
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Remplit automatiquement la quantité ({selectedItem.packageQuantity} par {selectedItem.packageLabel}).
                  </p>
                </div>
              ) : null}
              <div>
                <Label htmlFor="movement-quantity">Quantité ({selectedItem?.unit || "unité"})</Label>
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
                {["Date", "Article", "Entrepôt", "Sens", "Quantité", "Référence", ""].map((label) => (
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
                  <TableCell colSpan={7} className="px-5 py-4 text-sm text-gray-500">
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
                  <TableCell className="px-5 py-4">
                    <Button variant="outline" size="sm" onClick={() => setMovementToDelete(movement)}>
                      Supprimer
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-5 py-4 text-sm text-gray-500">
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

      <ConfirmDialog
        isOpen={movementToDelete !== null}
        title="Supprimer ce mouvement ?"
        description={
          movementToDelete
            ? `Le mouvement "${movementToDelete.itemName}" (${movementToDelete.quantity} ${movementToDelete.itemUnit ?? ""}) sera définitivement supprimé et le stock recalculé. À utiliser pour corriger une erreur de saisie, pas pour annuler une opération réelle.`
            : undefined
        }
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => movementToDelete && deleteMutation.mutate(movementToDelete.id)}
        onCancel={() => setMovementToDelete(null)}
      />
    </div>
  );
}
