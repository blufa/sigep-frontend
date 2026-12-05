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
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { AssetUploadField } from "@/components/content/asset-upload-field";
import { createArticle, deleteArticle, listArticles, updateArticle } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { Article } from "@/lib/types/content";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const schema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  slug: z.string().min(1, "Le slug est requis"),
  category: z.string().optional(),
  excerpt: z.string().optional(),
  body: z.string().optional(),
  publishedAt: z.string().optional(),
  published: z.boolean(),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = { title: "", slug: "", category: "", excerpt: "", body: "", publishedAt: "", published: false };

const textareaClass =
  "h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10";

export default function ArticlesPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Article | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Article | null>(null);
  const [coverAssetId, setCoverAssetId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-articles"], queryFn: listArticles });

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const input = { ...values, publishedAt: values.publishedAt || null, coverAssetId };
      return editing ? updateArticle(editing.id, input) : createArticle(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Article mis à jour" : "Article créé");
      queryClient.invalidateQueries({ queryKey: ["content-articles"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
      setCoverAssetId(null);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteArticle,
    onSuccess: () => {
      toast.success("Article supprimé");
      queryClient.invalidateQueries({ queryKey: ["content-articles"] });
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
    setCoverAssetId(null);
    setShowForm(true);
  }

  function openEdit(article: Article) {
    setEditing(article);
    reset({
      title: article.title,
      slug: article.slug,
      category: article.category ?? "",
      excerpt: article.excerpt ?? "",
      body: article.body ?? "",
      publishedAt: article.publishedAt ?? "",
      published: article.published,
    });
    setCoverAssetId(article.coverAssetId);
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Actualités"
        description="Articles publiés sur la page Actualités du site vitrine."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouvel article"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier l'article" : "Nouvel article"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <AssetUploadField label="Image de couverture" assetId={coverAssetId} onChange={setCoverAssetId} kind="image" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="title">Titre</Label>
                  <Input
                    id="title"
                    {...register("title", {
                      onChange: (e) => {
                        if (!editing) setValue("slug", slugify(e.target.value));
                      },
                    })}
                  />
                  {errors.title ? <p className="mt-1 text-xs text-error-500">{errors.title.message}</p> : null}
                </div>
                <div>
                  <Label htmlFor="slug">Slug (URL)</Label>
                  <div className="flex gap-2">
                    <Input id="slug" {...register("slug")} />
                    <Button type="button" variant="outline" size="sm" onClick={() => setValue("slug", slugify(getValues("title")))}>
                      Générer
                    </Button>
                  </div>
                  {errors.slug ? <p className="mt-1 text-xs text-error-500">{errors.slug.message}</p> : null}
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
              <div>
                <Label htmlFor="excerpt">Extrait</Label>
                <textarea id="excerpt" rows={2} className={textareaClass} {...register("excerpt")} />
              </div>
              <div>
                <Label htmlFor="body">Corps de l&apos;article</Label>
                <textarea id="body" rows={8} className={textareaClass} {...register("body")} />
              </div>
              <div className="flex items-center gap-2">
                <input id="published" type="checkbox" {...register("published")} className="h-4 w-4" />
                <Label htmlFor="published" className="mb-0">Publié (visible sur le site)</Label>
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
                {["Titre", "Catégorie", "Publication", "Statut", ""].map((label) => (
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
              {data?.map((article) => (
                <TableRow key={article.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{article.title}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{article.category ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{article.publishedAt ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge label={article.published ? "Publié" : "Brouillon"} tone={article.published ? "success" : "neutral"} />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(article)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(article)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="px-5 py-4 text-sm text-gray-500">
                    Aucun article enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer cet article ?"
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
