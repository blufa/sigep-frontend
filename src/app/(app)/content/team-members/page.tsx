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
import { createTeamMember, deleteTeamMember, listTeamMembers, updateTeamMember } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { TeamMember } from "@/lib/types/content";

const schema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  role: z.string().optional(),
  quote: z.string().optional(),
  sortOrder: z.number().int().min(0),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = { name: "", role: "", quote: "", sortOrder: 0 };

const textareaClass =
  "h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10";

export default function TeamMembersPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<TeamMember | null>(null);
  const [photoAssetId, setPhotoAssetId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-team-members"], queryFn: listTeamMembers });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const input = { ...values, photoAssetId };
      return editing ? updateTeamMember(editing.id, input) : createTeamMember(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Membre mis à jour" : "Membre créé");
      queryClient.invalidateQueries({ queryKey: ["content-team-members"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
      setPhotoAssetId(null);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTeamMember,
    onSuccess: () => {
      toast.success("Membre supprimé");
      queryClient.invalidateQueries({ queryKey: ["content-team-members"] });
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
    setPhotoAssetId(null);
    setShowForm(true);
  }

  function openEdit(teamMember: TeamMember) {
    setEditing(teamMember);
    reset({
      name: teamMember.name,
      role: teamMember.role ?? "",
      quote: teamMember.quote ?? "",
      sortOrder: teamMember.sortOrder,
    });
    setPhotoAssetId(teamMember.photoAssetId);
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Équipe"
        description="Responsables affichés sur la page Organisation, et citation pour le « Message du Directeur »."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouveau membre"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier le membre" : "Nouveau membre"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <AssetUploadField label="Photo" assetId={photoAssetId} onChange={setPhotoAssetId} kind="image" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="name">Nom</Label>
                  <Input id="name" {...register("name")} />
                  {errors.name ? <p className="mt-1 text-xs text-error-500">{errors.name.message}</p> : null}
                </div>
                <div>
                  <Label htmlFor="role">Fonction</Label>
                  <Input id="role" {...register("role")} placeholder="Ex. Directeur Général" />
                </div>
                <div>
                  <Label htmlFor="sortOrder">Ordre d&apos;affichage</Label>
                  <Input id="sortOrder" type="number" {...register("sortOrder", { valueAsNumber: true })} />
                </div>
              </div>
              <div>
                <Label htmlFor="quote">Citation (ex. message du directeur)</Label>
                <textarea id="quote" rows={3} className={textareaClass} {...register("quote")} />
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
                {["Nom", "Fonction", "Ordre", ""].map((label) => (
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
              {data?.map((teamMember) => (
                <TableRow key={teamMember.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{teamMember.name}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{teamMember.role ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{teamMember.sortOrder}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(teamMember)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(teamMember)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="px-5 py-4 text-sm text-gray-500">
                    Aucun membre enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer ce membre ?"
        description={toDelete ? `« ${toDelete.name} » sera définitivement supprimé.` : undefined}
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
