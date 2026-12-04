"use client";

import { useEffect, useRef, useState } from "react";
import { Printer, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Prévisualisation d'un PDF déjà généré (blob URL) avant impression/téléchargement.
 *
 * Rendu en pages-images via pdf.js plutôt que dans un <iframe> pointant le PDF : le visualiseur PDF
 * natif embarqué dans un <iframe> n'est pas fiable sur mobile/tablette — selon le navigateur, il peut
 * rester totalement vide, ou n'afficher que la première page sans aucun moyen fiable de défiler ou de
 * sauter aux pages suivantes (le fragment #page=N est ignoré). pdf.js tourne en JS pur et produit un
 * rendu identique sur toutes les plateformes.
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
  /** Document de 2 pages (recto/verso) — affiche des raccourcis qui font défiler jusqu'à la page. */
  twoPage?: boolean;
}) {
  const [pageImages, setPageImages] = useState<string[]>([]);
  const [isRendering, setIsRendering] = useState(false);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // Rien à faire tant qu'il n'y a pas d'URL : l'affichage ci-dessous masque déjà pageImages
    // derrière le placeholder "Génération du PDF…" dans ce cas (voir `!pdfUrl || isRendering`),
    // pas besoin de réinitialiser l'état ici.
    if (!pdfUrl) return;
    let cancelled = false;

    (async () => {
      setIsRendering(true);
      setPageImages([]);
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
      const targetWidthPx = 900;
      const images: string[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        if (cancelled) return;
        const page = await pdf.getPage(pageNumber);
        const baseViewport = page.getViewport({ scale: 1 });
        // Rendu à 2x la largeur cible pour rester net sur les écrans haute densité (retina/mobile).
        const viewport = page.getViewport({ scale: (targetWidthPx / baseViewport.width) * 2 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, viewport }).promise;
        images.push(canvas.toDataURL("image/png"));
      }
      if (!cancelled) {
        setPageImages(images);
        setIsRendering(false);
      }
    })().catch(() => {
      if (!cancelled) setIsRendering(false);
    });

    return () => {
      cancelled = true;
    };
  }, [pdfUrl]);

  if (!isOpen) return null;

  function handlePrint() {
    const iframe = document.getElementById("pdf-print-frame") as HTMLIFrameElement | null;
    iframe?.contentWindow?.print();
  }

  function scrollToPage(pageNumber: number) {
    pageRefs.current[pageNumber - 1]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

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
        {twoPage && pageImages.length > 1 ? (
          <div className="flex shrink-0 justify-center gap-2 border-b border-gray-200 bg-gray-50 py-2 dark:border-gray-800 dark:bg-gray-900">
            <button
              type="button"
              onClick={() => scrollToPage(1)}
              className="rounded-md px-3 py-1 text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              Recto
            </button>
            <button
              type="button"
              onClick={() => scrollToPage(2)}
              className="rounded-md px-3 py-1 text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              Verso
            </button>
          </div>
        ) : null}
        <div className="min-h-0 flex-1 overflow-y-auto bg-gray-100 p-4 dark:bg-gray-950">
          {!pdfUrl || isRendering ? (
            <div className="flex h-full items-center justify-center text-sm text-gray-500">
              {pdfUrl ? "Chargement de l'aperçu…" : "Génération du PDF…"}
            </div>
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-4">
              {pageImages.map((src, i) => (
                <div key={i} ref={(el) => { pageRefs.current[i] = el; }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- image générée dynamiquement (data URL canvas), pas un asset statique */}
                  <img
                    src={src}
                    alt={`${title} — page ${i + 1}`}
                    className="w-full rounded-md border border-gray-200 shadow-sm dark:border-gray-800"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        {pdfUrl ? (
          <iframe id="pdf-print-frame" src={pdfUrl} className="hidden" title={`${title} (impression)`} />
        ) : null}
      </div>
    </div>
  );
}
