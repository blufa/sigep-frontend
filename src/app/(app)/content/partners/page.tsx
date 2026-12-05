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
import { createPartner, deletePartner, listPartners, updatePartner } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { Partner } from "@/lib/types/content";

const schema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  sortOrder: z.number().int().min(0),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = { name: "", sortOrder: 0 };

export default function PartnersPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Partner | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Partner | null>(null);
  const [logoAssetId, setLogoAssetId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-partners"], queryFn: listPartners });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const input = { ...values, logoAssetId };
      return editing ? updatePartner(editing.id, input) : createPartner(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Partenaire mis à jour" : "Partenaire créé");
      queryClient.invalidateQueries({ queryKey: ["content-partners"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
      setLogoAssetId(null);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deletePartner,
    onSuccess: () => {
      toast.success("Partenaire supprimé");
      queryClient.invalidateQueries({ queryKey: ["content-partners"] });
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
    setLogoAssetId(null);
    setShowForm(true);
  }

  function openEdit(partner: Partner) {
    setEditing(partner);
    reset({ name: partner.name, sortOrder: partner.sortOrder });
    setLogoAssetId(partner.logoAssetId);
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Partenaires"
        description="Partenaires institutionnels affichés sur l'Accueil du site vitrine."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouveau partenaire"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier le partenaire" : "Nouveau partenaire"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <AssetUploadField label="Logo" assetId={logoAssetId} onChange={setLogoAssetId} kind="image" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="name">Nom</Label>
                  <Input id="name" {...register("name")} />
                  {errors.name ? <p className="mt-1 text-xs text-error-500">{errors.name.message}</p> : null}
                </div>
                <div>
                  <Label htmlFor="sortOrder">Ordre d&apos;affichage</Label>
                  <Input id="sortOrder" type="number" {...register("sortOrder", { valueAsNumber: true })} />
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
                {["Nom", "Ordre", ""].map((label) => (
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
                  <TableCell colSpan={3} className="px-5 py-4 text-sm text-gray-500">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : null}
              {data?.map((partner) => (
                <TableRow key={partner.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{partner.name}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{partner.sortOrder}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(partner)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(partner)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="px-5 py-4 text-sm text-gray-500">
                    Aucun partenaire enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer ce partenaire ?"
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
