"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { PdfPreviewModal } from "@/components/ui/pdf-preview-modal";
import { listEmployees } from "@/lib/api/employees";
import { getBusinessCardPdfBlobUrl, getBusinessCardSheetPdfBlobUrl } from "@/lib/api/business-cards";
import { extractErrorMessage } from "@/lib/api/client";

export default function BusinessCardsPage() {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const { data: employees } = useQuery({
    queryKey: ["employees", "business-cards"],
    queryFn: () => listEmployees(0, 200),
  });

  function toggleEmployee(id: number) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((v) => v !== id) : [...current, id]));
  }

  async function handlePreview() {
    if (selectedIds.length === 0) return;
    setIsPreviewOpen(true);
    setIsLoadingPreview(true);
    try {
      const url =
        selectedIds.length === 1
          ? await getBusinessCardPdfBlobUrl(selectedIds[0])
          : await getBusinessCardSheetPdfBlobUrl(selectedIds);
      setPdfUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return url;
      });
    } catch (error) {
      toast.error(extractErrorMessage(error, "Impossible de générer la carte de visite"));
      setIsPreviewOpen(false);
    } finally {
      setIsLoadingPreview(false);
    }
  }

  function handleClosePreview() {
    setIsPreviewOpen(false);
  }

  function handleDownload() {
    if (!pdfUrl) return;
    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = selectedIds.length === 1 ? "carte-visite.pdf" : "planche-cartes-visite.pdf";
    link.click();
  }

  const employeeOptions = employees?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Cartes de visite"
        description="Carte officielle SNIESM (recto/verso, 85×55mm) — unique ou en planche A4 (10 par page)."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent>
            <p className="mb-3 text-sm font-medium text-gray-800">Employés</p>
            <div className="max-h-96 space-y-1 overflow-y-auto">
              {employeeOptions.map((employee) => (
                <label
                  key={employee.id}
                  className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-gray-100"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={selectedIds.includes(employee.id)}
                    onChange={() => toggleEmployee(employee.id)}
                  />
                  <span>
                    {employee.lastName} {employee.firstName} | {employee.matricule}
                  </span>
                </label>
              ))}
              {employeeOptions.length === 0 ? (
                <p className="text-sm text-gray-500">Aucun employé enregistré.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <Card>
            <CardContent>
              <p className="mb-4 text-sm text-gray-500">
                {selectedIds.length === 0
                  ? "Sélectionnez au moins un employé pour générer sa carte de visite."
                  : selectedIds.length === 1
                    ? "1 employé sélectionné — carte unique (format exact 85×55mm)."
                    : `${selectedIds.length} employés sélectionnés — planche A4 (2 colonnes × 5 lignes).`}
              </p>
              <Button onClick={handlePreview} disabled={selectedIds.length === 0 || isLoadingPreview}>
                {isLoadingPreview ? "Génération…" : "Aperçu / Télécharger le PDF"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <PdfPreviewModal
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
        pdfUrl={isLoadingPreview ? null : pdfUrl}
        title={selectedIds.length === 1 ? "Carte de visite" : "Planche de cartes de visite"}
        onDownload={handleDownload}
        twoPage={selectedIds.length === 1}
      />
    </div>
  );
}
