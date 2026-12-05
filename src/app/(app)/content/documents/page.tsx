"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { AssetUploadField } from "@/components/content/asset-upload-field";
import { createDocument, deleteDocument, listDocuments, updateDocument } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { Document } from "@/lib/types/content";

const schema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  category: z.string().optional(),
  publishedAt: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = { title: "", category: "", publishedAt: "" };

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Document | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Document | null>(null);
  const [fileAssetId, setFileAssetId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-documents"], queryFn: listDocuments });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      if (!fileAssetId) throw new Error("Veuillez téléverser un fichier PDF");
      const input = { ...values, publishedAt: values.publishedAt || null, fileAssetId };
      return editing ? updateDocument(editing.id, input) : createDocument(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Document mis à jour" : "Document créé");
      queryClient.invalidateQueries({ queryKey: ["content-documents"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
      setFileAssetId(null);
    },
    onError: (error) =>
      toast.error(extractErrorMessage(error, error instanceof Error ? error.message : "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      toast.success("Document supprimé");
      queryClient.invalidateQueries({ queryKey: ["content-documents"] });
      setToDelete(null);
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error, "Échec de la suppression"));
      setToDelete(null);
    },
  });

  function openCreate() {
    setEditing(null);
    reset(DEFAULTS);
    setFileAssetId(null);
    setShowForm(true);
  }

  function openEdit(document: Document) {
    setEditing(document);
    reset({ title: document.title, category: document.category ?? "", publishedAt: document.publishedAt ?? "" });
    setFileAssetId(document.fileAssetId);
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Documentation"
        description="Documents PDF publiés sur la page Documentation du site vitrine."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouveau document"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier le document" : "Nouveau document"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <AssetUploadField label="Fichier PDF" assetId={fileAssetId} onChange={setFileAssetId} kind="file" accept="application/pdf" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="title">Titre</Label>
                  <Input id="title" {...register("title")} />
                  {errors.title ? <p className="mt-1 text-xs text-error-500">{errors.title.message}</p> : null}
                </div>
                <div>
                  <Label htmlFor="category">Catégorie</Label>
                  <Input id="category" {...register("category")} />
                </div>
                <div>
                  <Label htmlFor="publishedAt">Date de publication</Label>
                  <Input id="publishedAt" type="date" {...register("publishedAt")} />
                </div>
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
                {["Titre", "Catégorie", "Publication", ""].map((label) => (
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
              {data?.map((document) => (
                <TableRow key={document.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{document.title}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{document.category ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{document.publishedAt ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(document)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(document)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="px-5 py-4 text-sm text-gray-500">
                    Aucun document enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer ce document ?"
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
