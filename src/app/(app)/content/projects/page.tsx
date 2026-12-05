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
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { AssetUploadField } from "@/components/content/asset-upload-field";
import { createProject, deleteProject, listProjects, updateProject } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { PROJECT_STATUS_LABELS, Project, ProjectStatus } from "@/lib/types/content";

const STATUSES = Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[];
const STATUS_TONES: Record<ProjectStatus, "success" | "accent" | "neutral"> = {
  ACHEVE: "success",
  EN_COURS: "accent",
  PROGRAMME: "neutral",
};

const schema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  category: z.string().optional(),
  region: z.string().optional(),
  status: z.enum(["PROGRAMME", "EN_COURS", "ACHEVE"]),
  description: z.string().optional(),
  funding: z.string().optional(),
  contractor: z.string().optional(),
  beneficiaries: z.string().optional(),
  location: z.string().optional(),
  sortOrder: z.number().int().min(0),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = {
  title: "",
  category: "",
  region: "",
  status: "PROGRAMME",
  description: "",
  funding: "",
  contractor: "",
  beneficiaries: "",
  location: "",
  sortOrder: 0,
};

const textareaClass =
  "h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10";

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Project | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Project | null>(null);
  const [beforePhotoAssetId, setBeforePhotoAssetId] = useState<number | null>(null);
  const [afterPhotoAssetId, setAfterPhotoAssetId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-projects"], queryFn: listProjects });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const input = { ...values, beforePhotoAssetId, afterPhotoAssetId };
      return editing ? updateProject(editing.id, input) : createProject(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Projet mis à jour" : "Projet créé");
      queryClient.invalidateQueries({ queryKey: ["content-projects"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
      setBeforePhotoAssetId(null);
      setAfterPhotoAssetId(null);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      toast.success("Projet supprimé");
      queryClient.invalidateQueries({ queryKey: ["content-projects"] });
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
    setBeforePhotoAssetId(null);
    setAfterPhotoAssetId(null);
    setShowForm(true);
  }

  function openEdit(project: Project) {
    setEditing(project);
    reset({
      title: project.title,
      category: project.category ?? "",
      region: project.region ?? "",
      status: project.status,
      description: project.description ?? "",
      funding: project.funding ?? "",
      contractor: project.contractor ?? "",
      beneficiaries: project.beneficiaries ?? "",
      location: project.location ?? "",
      sortOrder: project.sortOrder,
    });
    setBeforePhotoAssetId(project.beforePhotoAssetId);
    setAfterPhotoAssetId(project.afterPhotoAssetId);
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Projets et réalisations"
        description="Affichés sur la page Projets et réalisations du site vitrine."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouveau projet"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier le projet" : "Nouveau projet"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <AssetUploadField label="Photo avant" assetId={beforePhotoAssetId} onChange={setBeforePhotoAssetId} kind="image" />
                <AssetUploadField label="Photo après" assetId={afterPhotoAssetId} onChange={setAfterPhotoAssetId} kind="image" />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Label htmlFor="title">Titre</Label>
                  <Input id="title" {...register("title")} />
                  {errors.title ? <p className="mt-1 text-xs text-error-500">{errors.title.message}</p> : null}
                </div>
                <div>
                  <Label htmlFor="status">Statut</Label>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <Select id="status" value={field.value} onChange={field.onChange}>
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {PROJECT_STATUS_LABELS[status]}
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
                <div>
                  <Label htmlFor="region">Région</Label>
                  <Input id="region" {...register("region")} />
                </div>
                <div>
                  <Label htmlFor="location">Localisation précise</Label>
                  <Input id="location" {...register("location")} />
                </div>
                <div>
                  <Label htmlFor="funding">Financement</Label>
                  <Input id="funding" {...register("funding")} />
                </div>
                <div>
                  <Label htmlFor="contractor">Entreprise</Label>
                  <Input id="contractor" {...register("contractor")} />
                </div>
                <div>
                  <Label htmlFor="beneficiaries">Bénéficiaires</Label>
                  <Input id="beneficiaries" {...register("beneficiaries")} />
                </div>
                <div>
                  <Label htmlFor="sortOrder">Ordre d&apos;affichage</Label>
                  <Input id="sortOrder" type="number" {...register("sortOrder", { valueAsNumber: true })} />
                </div>
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <textarea id="description" rows={4} className={textareaClass} {...register("description")} />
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
                {["Titre", "Région", "Statut", "Ordre", ""].map((label) => (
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
              {data?.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{project.title}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{project.region ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge label={PROJECT_STATUS_LABELS[project.status]} tone={STATUS_TONES[project.status]} />
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{project.sortOrder}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(project)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(project)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="px-5 py-4 text-sm text-gray-500">
                    Aucun projet enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer ce projet ?"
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
