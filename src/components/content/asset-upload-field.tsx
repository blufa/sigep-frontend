"use client";

import { useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { extractErrorMessage } from "@/lib/api/client";
import { contentAssetUrl, uploadContentAsset } from "@/lib/api/content";

interface AssetUploadFieldProps {
  label: string;
  assetId: number | null | undefined;
  onChange: (assetId: number) => void;
  /** "image" affiche un aperçu miniature ; "file" affiche un lien vers le fichier actuel (PDF). */
  kind?: "image" | "file";
  accept?: string;
}

/** Champ de téléversement réutilisé par toutes les entités du module content référençant un
 * {@code ContentAsset} (TeamMember, Partner, Article, Project, Document, MediaItem). */
export function AssetUploadField({ label, assetId, onChange, kind = "image", accept }: AssetUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: uploadContentAsset,
    onSuccess: onChange,
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'envoi du fichier")),
  });

  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-center gap-4">
        {kind === "image" ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-gray-50 text-xs text-gray-400 hover:border-brand-300"
          >
            {assetId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={contentAssetUrl(assetId)} alt={label} className="h-full w-full object-contain" />
            ) : (
              "Ajouter"
            )}
          </button>
        ) : null}
        <div>
          <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploadMutation.isPending}>
            {assetId ? "Remplacer le fichier" : "Téléverser un fichier"}
          </Button>
          {kind === "file" && assetId ? (
            <a href={contentAssetUrl(assetId)} target="_blank" rel="noreferrer" className="ml-3 text-xs text-brand-600 hover:underline">
              Voir le fichier actuel
            </a>
          ) : null}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept ?? (kind === "image" ? "image/*" : "application/pdf")}
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadMutation.mutate(file);
          }}
        />
      </div>
    </div>
  );
}
