"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import dayjs from "dayjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SelectSearch } from "@/components/ui/select-search";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { PdfPreviewModal } from "@/components/ui/pdf-preview-modal";
import { createDelivery, getDeliveryPdfBlobUrl, listDeliveries } from "@/lib/api/deliveries";
import { listStockItems, listWarehouses } from "@/lib/api/stock";
import { listDeliveryRecipients } from "@/lib/api/recipients";
import { extractErrorMessage } from "@/lib/api/client";
import { Delivery, DeliveryLineInput, DeliveryStatus } from "@/lib/types/delivery";

const STATUS_LABEL: Record<DeliveryStatus, string> = {
  EN_TRANSIT: "En transit",
  CONFIRMEE: "Confirmée",
  ECART_SIGNALE: "Écart signalé",
};

const emptyLine: DeliveryLineInput = { itemId: 0, quantityShipped: 1 };

export default function DeliveriesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | "">("");
  const [showForm, setShowForm] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const [warehouseId, setWarehouseId] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [destinationName, setDestinationName] = useState("");
  const [destinationContact, setDestinationContact] = useState("");
  const [destinationPhone, setDestinationPhone] = useState("");
  const [packageCount, setPackageCount] = useState("1");
  const [lines, setLines] = useState<DeliveryLineInput[]>([{ ...emptyLine }]);

  const { data: recipients } = useQuery({
    queryKey: ["delivery-recipients", "deliveries"],
    queryFn: () => listDeliveryRecipients(0, 500),
  });

  function selectRecipient(id: string) {
    setRecipientId(id);
    const recipient = (recipients?.items ?? []).find((r) => String(r.id) === id);
    if (recipient) {
      setDestinationName(recipient.name);
      setDestinationContact(recipient.contactName ?? "");
      setDestinationPhone(recipient.contactPhone ?? "");
    }
  }

  const { data, isLoading } = useQuery({
    queryKey: ["deliveries", page, statusFilter],
    queryFn: () => listDeliveries({ page, size: 20, status: statusFilter || undefined }),
  });

  const { data: warehouses } = useQuery({
    queryKey: ["warehouses", "deliveries"],
    queryFn: () => listWarehouses(0, 200),
  });

  const { data: items } = useQuery({
    queryKey: ["stock-items", "deliveries"],
    queryFn: () => listStockItems(0, 200),
  });

  function resetForm() {
    setWarehouseId("");
    setRecipientId("");
    setDestinationName("");
    setDestinationContact("");
    setDestinationPhone("");
    setPackageCount("1");
    setLines([{ ...emptyLine }]);
  }

  function openCreate() {
    resetForm();
    setShowForm(true);
  }

  function addLine() {
    setLines((current) => [...current, { ...emptyLine }]);
  }

  function removeLine(index: number) {
    setLines((current) => current.filter((_, i) => i !== index));
  }

  function updateLine(index: number, field: keyof DeliveryLineInput, value: number) {
    setLines((current) => current.map((line, i) => (i === index ? { ...line, [field]: value } : line)));
  }

  async function openPreview(id: number) {
    setIsPreviewOpen(true);
    try {
      const url = await getDeliveryPdfBlobUrl(id);
      setPdfUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return url;
      });
    } catch (error) {
      toast.error(extractErrorMessage(error, "Impossible de générer le PDF du bon de livraison"));
      setIsPreviewOpen(false);
    }
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      createDelivery({
        warehouseId: Number(warehouseId),
        destinationName,
        destinationContact: destinationContact || undefined,
        destinationPhone: destinationPhone || undefined,
        packageCount: Number(packageCount) || 1,
        lines: lines.filter((l) => l.itemId > 0),
      }),
    onSuccess: async (saved) => {
      toast.success("Bon de livraison créé — sortie de stock enregistrée");
      queryClient.invalidateQueries({ queryKey: ["deliveries"] });
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      setShowForm(false);
      resetForm();
      await openPreview(saved.id);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de la création du bon de livraison")),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!warehouseId || !destinationName.trim() || lines.filter((l) => l.itemId > 0).length === 0) {
      toast.error("Entrepôt, destination et au moins une ligne sont requis");
      return;
    }
    saveMutation.mutate();
  }

  function handleClosePreview() {
    setIsPreviewOpen(false);
  }

  function handleDownloadPdf() {
    if (!pdfUrl) return;
    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = "bon-livraison.pdf";
    link.click();
  }

  function statusTone(status: DeliveryStatus) {
    if (status === "CONFIRMEE") return "success" as const;
    if (status === "ECART_SIGNALE") return "danger" as const;
    return "accent" as const;
  }

  return (
    <div>
      <PageHeader
        title="Bons de livraison"
        description="QR de confirmation scannable par le directeur de l'école destinataire — sans compte SIGEP."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouveau bon"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Nouveau bon de livraison</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="delivery-warehouse">Entrepôt d&apos;origine</Label>
                  <SelectSearch
                    id="delivery-warehouse"
                    value={warehouseId}
                    onChange={setWarehouseId}
                    placeholder="Rechercher un entrepôt…"
                    options={(warehouses?.items ?? []).map((w) => ({ value: String(w.id), label: w.name }))}
                  />
                </div>
                <div>
                  <Label htmlFor="delivery-recipient">Destinataire connu (optionnel)</Label>
                  <SelectSearch
                    id="delivery-recipient"
                    value={recipientId}
                    onChange={selectRecipient}
                    placeholder="Rechercher une école/DPE/DCE…"
                    options={(recipients?.items ?? []).map((r) => ({ value: String(r.id), label: r.name }))}
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Remplit la destination ci-dessous — ou laissez vide et saisissez-la directement.
                  </p>
                </div>
                <div>
                  <Label htmlFor="delivery-destination">Destination (école/DPE/DCE)</Label>
                  <Input
                    id="delivery-destination"
                    value={destinationName}
                    onChange={(e) => setDestinationName(e.target.value)}
                    placeholder="Ex. École primaire de Kankan-centre"
                  />
                </div>
                <div>
                  <Label htmlFor="delivery-contact">Contact destinataire (optionnel)</Label>
                  <Input id="delivery-contact" value={destinationContact} onChange={(e) => setDestinationContact(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="delivery-phone">Téléphone destinataire (optionnel)</Label>
                  <Input id="delivery-phone" value={destinationPhone} onChange={(e) => setDestinationPhone(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="delivery-package-count">Nombre de colis</Label>
                  <Input
                    id="delivery-package-count"
                    type="number"
                    min={1}
                    value={packageCount}
                    onChange={(e) => setPackageCount(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-gray-400">Une étiquette QR à coller sera générée par colis.</p>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label className="mb-0">Articles expédiés</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addLine}>
                    + Ajouter une ligne
                  </Button>
                </div>
                <div className="space-y-2">
                  {lines.map((line, index) => (
                    <div key={index} className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200 p-3 sm:grid-cols-5 sm:items-end dark:border-gray-800">
                      <div className="sm:col-span-3">
                        <SelectSearch
                          value={line.itemId ? String(line.itemId) : ""}
                          onChange={(value) => updateLine(index, "itemId", Number(value))}
                          placeholder="Rechercher un article…"
                          options={(items?.items ?? []).map((item) => ({ value: String(item.id), label: item.name }))}
                        />
                      </div>
                      <div>
                        <Input
                          type="number"
                          min={1}
                          value={line.quantityShipped}
                          onChange={(e) => updateLine(index, "quantityShipped", Number(e.target.value))}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        title="Supprimer"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-gray-300 text-error-500 hover:bg-gray-100"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  Créer et générer le PDF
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
        <div className="flex items-center justify-end border-b border-gray-100 px-5 py-3 dark:border-gray-800">
          <div className="w-48">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as DeliveryStatus | "");
                setPage(0);
              }}
            >
              <option value="">Tous statuts</option>
              <option value="EN_TRANSIT">En transit</option>
              <option value="CONFIRMEE">Confirmée</option>
              <option value="ECART_SIGNALE">Écart signalé</option>
            </Select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800">
              <TableRow>
                {["N°", "Date", "Entrepôt", "Destination", "Statut", ""].map((label) => (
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
              {data?.items.map((delivery: Delivery) => (
                <TableRow key={delivery.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{delivery.numero}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {dayjs(delivery.createdAt).format("DD/MM/YYYY")}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{delivery.warehouseName}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{delivery.destinationName}</TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge label={STATUS_LABEL[delivery.status]} tone={statusTone(delivery.status)} />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <Button variant="outline" size="sm" onClick={() => openPreview(delivery.id)}>
                      Aperçu PDF
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-4 text-sm text-gray-500">
                    Aucun bon de livraison enregistré.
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

      <PdfPreviewModal
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
        pdfUrl={pdfUrl}
        title="Bon de livraison"
        onDownload={handleDownloadPdf}
      />
    </div>
  );
}
