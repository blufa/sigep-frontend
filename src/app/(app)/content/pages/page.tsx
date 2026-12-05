"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { AssetUploadField } from "@/components/content/asset-upload-field";
import { listSitePages, upsertSitePage } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { PAGE_KEY_LABELS, PAGE_KEYS_WITH_TITLE, PageKey } from "@/lib/types/content";

const textareaClass =
  "h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10";

const PAGE_KEYS = Object.keys(PAGE_KEY_LABELS) as PageKey[];

export default function SitePagesPage() {
  const queryClient = useQueryClient();
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [bodies, setBodies] = useState<Record<string, string>>({});
  const [images, setImages] = useState<Record<string, number | null>>({});

  const { data, isLoading } = useQuery({ queryKey: ["content-site-pages"], queryFn: listSitePages });

  useEffect(() => {
    if (data) {
      // Synchronisation volontaire : copie le contenu chargé depuis l'API dans l'état local
      // éditable de chaque page, une fois la requête résolue.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTitles((current) => {
        const next = { ...current };
        for (const page of data) {
          if (!(page.pageKey in next)) next[page.pageKey] = page.title ?? "";
        }
        return next;
      });
      setBodies((current) => {
        const next = { ...current };
        for (const page of data) {
          if (!(page.pageKey in next)) next[page.pageKey] = page.body;
        }
        return next;
      });
      setImages((current) => {
        const next = { ...current };
        for (const page of data) {
          if (!(page.pageKey in next)) next[page.pageKey] = page.imageAssetId;
        }
        return next;
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: ({
      pageKey,
      title,
      body,
      imageAssetId,
    }: {
      pageKey: PageKey;
      title: string;
      body: string;
      imageAssetId: number | null;
    }) => upsertSitePage(pageKey, body, imageAssetId, title || null),
    onSuccess: () => {
      toast.success("Contenu enregistré");
      queryClient.invalidateQueries({ queryKey: ["content-site-pages"] });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  return (
    <div>
      <PageHeader
        title="Contenu des pages"
        description="Textes narratifs du site vitrine qui ne rentrent pas dans une entité structurée (historique, vision, message du directeur…)."
      />

      {isLoading ? <p className="text-sm text-gray-500">Chargement…</p> : null}

      <div className="space-y-6">
        {PAGE_KEYS.map((pageKey) => {
          const hasTitle = PAGE_KEYS_WITH_TITLE.includes(pageKey);
          return (
            <Card key={pageKey}>
              <CardHeader>
                <CardTitle>{PAGE_KEY_LABELS[pageKey]}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <AssetUploadField
                    label="Image illustrative (optionnelle)"
                    assetId={images[pageKey] ?? null}
                    onChange={(assetId) => setImages({ ...images, [pageKey]: assetId })}
                    kind="image"
                  />
                </div>
                {hasTitle ? (
                  <div className="mb-4">
                    <Label htmlFor={`title-${pageKey}`}>Titre</Label>
                    <Input
                      id={`title-${pageKey}`}
                      value={titles[pageKey] ?? ""}
                      onChange={(e) => setTitles({ ...titles, [pageKey]: e.target.value })}
                    />
                  </div>
                ) : null}
                <Label htmlFor={`body-${pageKey}`}>Texte</Label>
                <textarea
                  id={`body-${pageKey}`}
                  rows={5}
                  className={textareaClass}
                  value={bodies[pageKey] ?? ""}
                  onChange={(e) => setBodies({ ...bodies, [pageKey]: e.target.value })}
                />
                <div className="mt-3">
                  <Button
                    type="button"
                    disabled={mutation.isPending}
                    onClick={() =>
                      mutation.mutate({
                        pageKey,
                        title: titles[pageKey] ?? "",
                        body: bodies[pageKey] ?? "",
                        imageAssetId: images[pageKey] ?? null,
                      })
                    }
                  >
                    Enregistrer
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
