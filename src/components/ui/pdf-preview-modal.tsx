"use client";

import { useState } from "react";
import { Printer, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Prévisualisation d'un PDF déjà généré (blob URL) avant impression/téléchargement — le visualiseur
 * PDF natif du navigateur (dans l'<iframe>) garantit un rendu strictement identique au document final,
 * sans dupliquer sa mise en page dans un composant React séparé (risque de décalage entre l'aperçu et
 * le vrai PDF).
 */
export function PdfPreviewModal({
  isOpen,
  onClose,
  pdfUrl,
  title,
  onDownload,
  twoPage = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  pdfUrl: string | null;
  title: string;
  onDownload: () => void;
  /** Document de 2 pages (recto/verso) — affiche un sélecteur de page explicite, le défilement
   * tactile dans un <iframe> PDF imbriqué n'étant pas fiable sur mobile/tablette (certains
   * navigateurs n'affichent alors que la première page, sans aucun moyen de faire défiler). */
  twoPage?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [lastPdfUrl, setLastPdfUrl] = useState(pdfUrl);
  if (pdfUrl !== lastPdfUrl) {
    setLastPdfUrl(pdfUrl);
    setPage(1);
  }

  if (!isOpen) return null;

  function handlePrint() {
    const iframe = document.getElementById("pdf-preview-frame") as HTMLIFrameElement | null;
    iframe?.contentWindow?.print();
  }

  const frameSrc = pdfUrl ? (twoPage ? `${pdfUrl}#page=${page}` : pdfUrl) : null;

  return (
    <div className="fixed inset-0 z-99999 flex items-center justify-center bg-gray-400/50 p-4 backdrop-blur-[8px]">
      <div className="flex h-[90vh] w-full max-w-5xl flex-col rounded-2xl bg-white shadow-theme-lg dark:bg-gray-900">
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-3 dark:border-gray-800">
          <h2 className="text-sm font-semibold text-gray-800 dark:text-white/90">{title}</h2>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handlePrint} disabled={!pdfUrl}>
              <Printer className="mr-1.5 h-4 w-4" /> Imprimer
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onDownload} disabled={!pdfUrl}>
              <Download className="mr-1.5 h-4 w-4" /> Télécharger
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/5"
              aria-label="Fermer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {twoPage && pdfUrl ? (
          <div className="flex shrink-0 justify-center gap-2 border-b border-gray-200 bg-gray-50 py-2 dark:border-gray-800 dark:bg-gray-900">
            <button
              type="button"
              onClick={() => setPage(1)}
              className={`rounded-md px-3 py-1 text-sm font-medium ${page === 1 ? "bg-brand-500 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              Recto
            </button>
            <button
              type="button"
              onClick={() => setPage(2)}
              className={`rounded-md px-3 py-1 text-sm font-medium ${page === 2 ? "bg-brand-500 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              Verso
            </button>
          </div>
        ) : null}
        <div className="min-h-0 flex-1 bg-gray-100 dark:bg-gray-950">
          {frameSrc ? (
            <iframe id="pdf-preview-frame" src={frameSrc} title={title} className="h-full w-full" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-500">Génération du PDF…</div>
          )}
        </div>
      </div>
    </div>
  );
}
