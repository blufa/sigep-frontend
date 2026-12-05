"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { AssetUploadField } from "@/components/content/asset-upload-field";
import { createMediaItem, deleteMediaItem, listMediaItems, updateMediaItem } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { MediaItem, MediaType } from "@/lib/types/content";

const MEDIA_TYPE_LABELS: Record<MediaType, string> = { PHOTO: "Photo", VIDEO: "Vidéo" };

const schema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  category: z.string().optional(),
  type: z.enum(["PHOTO", "VIDEO"]),
  videoUrl: z.string().optional(),
  sortOrder: z.number().int().min(0),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = { title: "", category: "", type: "PHOTO", videoUrl: "", sortOrder: 0 };

export default function MediaItemsPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<MediaItem | null>(null);
  const [assetId, setAssetId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-media-items"], queryFn: listMediaItems });

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const type = watch("type");

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const input = { ...values, assetId: values.type === "PHOTO" ? assetId : null };
      return editing ? updateMediaItem(editing.id, input) : createMediaItem(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Média mis à jour" : "Média créé");
      queryClient.invalidateQueries({ queryKey: ["content-media-items"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
      setAssetId(null);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMediaItem,
    onSuccess: () => {
      toast.success("Média supprimé");
      queryClient.invalidateQueries({ queryKey: ["content-media-items"] });
      setToDelete(null);
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error, "Échec de la suppression"));
      setToDelete(null);
    },
  });

  function openCreate() {
    setEditing(null);
    reset({ ...DEFAULTS, sortOrder: data?.length ?? 0 });
    setAssetId(null);
    setShowForm(true);
  }

  function openEdit(mediaItem: MediaItem) {
    setEditing(mediaItem);
    reset({
      title: mediaItem.title,
      category: mediaItem.category ?? "",
      type: mediaItem.type,
      videoUrl: mediaItem.videoUrl ?? "",
      sortOrder: mediaItem.sortOrder,
    });
    setAssetId(mediaItem.assetId);
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Galerie multimédia"
        description="Photos et vidéos affichées sur la page Galerie du site vitrine."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouveau média"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier le média" : "Nouveau média"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="title">Titre</Label>
                  <Input id="title" {...register("title")} />
                  {errors.title ? <p className="mt-1 text-xs text-error-500">{errors.title.message}</p> : null}
                </div>
                <div>
                  <Label htmlFor="type">Type</Label>
                  <Controller
                    name="type"
                    control={control}
                    render={({ field }) => (
                      <Select id="type" value={field.value} onChange={field.onChange}>
                        {(Object.keys(MEDIA_TYPE_LABELS) as MediaType[]).map((value) => (
                          <option key={value} value={value}>
                            {MEDIA_TYPE_LABELS[value]}
                          </option>
                        ))}
                      </Select>
                    )}
                  />
                </div>
                <div>
                  <Label htmlFor="category">Catégorie</Label>
                  <Input id="category" {...register("category")} />
                </div>
              </div>
              {type === "PHOTO" ? (
                <AssetUploadField label="Photo" assetId={assetId} onChange={setAssetId} kind="image" />
              ) : (
                <div>
                  <Label htmlFor="videoUrl">URL de la vidéo (YouTube, etc.)</Label>
                  <Input id="videoUrl" {...register("videoUrl")} placeholder="https://www.youtube.com/watch?v=…" />
                </div>
              )}
              <div className="sm:w-1/3">
                <Label htmlFor="sortOrder">Ordre d&apos;affichage</Label>
                <Input id="sortOrder" type="number" {...register("sortOrder", { valueAsNumber: true })} />
              </div>
              <div className="flex gap-2">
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
                {["Titre", "Type", "Catégorie", "Ordre", ""].map((label) => (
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
              {data?.map((mediaItem) => (
                <TableRow key={mediaItem.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{mediaItem.title}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {MEDIA_TYPE_LABELS[mediaItem.type]}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{mediaItem.category ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{mediaItem.sortOrder}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(mediaItem)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(mediaItem)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="px-5 py-4 text-sm text-gray-500">
                    Aucun média enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer ce média ?"
        description={toDelete ? `« ${toDelete.title} » sera définitivement supprimé.` : undefined}
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
