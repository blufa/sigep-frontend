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
import { createKeyFigure, deleteKeyFigure, listKeyFigures, updateKeyFigure } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { KeyFigure } from "@/lib/types/content";

const schema = z.object({
  label: z.string().min(1, "Le libellé est requis"),
  value: z.string().min(1, "La valeur est requise"),
  sortOrder: z.number().int().min(0),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = { label: "", value: "", sortOrder: 0 };

export default function KeyFiguresPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<KeyFigure | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<KeyFigure | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-key-figures"], queryFn: listKeyFigures });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => (editing ? updateKeyFigure(editing.id, values) : createKeyFigure(values)),
    onSuccess: () => {
      toast.success(editing ? "Chiffre clé mis à jour" : "Chiffre clé créé");
      queryClient.invalidateQueries({ queryKey: ["content-key-figures"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteKeyFigure,
    onSuccess: () => {
      toast.success("Chiffre clé supprimé");
      queryClient.invalidateQueries({ queryKey: ["content-key-figures"] });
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
    setShowForm(true);
  }

  function openEdit(keyFigure: KeyFigure) {
    setEditing(keyFigure);
    reset(keyFigure);
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Chiffres clés"
        description="Affichés sur l'Accueil du site vitrine (ex. « 120 écoles construites »)."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouveau chiffre clé"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier le chiffre clé" : "Nouveau chiffre clé"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => mutation.mutate(values))}
              className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
            >
              <div>
                <Label htmlFor="label">Libellé</Label>
                <Input id="label" {...register("label")} placeholder="Ex. Écoles construites" />
                {errors.label ? <p className="mt-1 text-xs text-error-500">{errors.label.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="value">Valeur</Label>
                <Input id="value" {...register("value")} placeholder="Ex. 120" />
                {errors.value ? <p className="mt-1 text-xs text-error-500">{errors.value.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="sortOrder">Ordre d&apos;affichage</Label>
                <Input id="sortOrder" type="number" {...register("sortOrder", { valueAsNumber: true })} />
              </div>
              <div className="flex gap-2 sm:col-span-3">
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
                {["Libellé", "Valeur", "Ordre", ""].map((label) => (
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
              {data?.map((keyFigure) => (
                <TableRow key={keyFigure.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{keyFigure.label}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{keyFigure.value}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{keyFigure.sortOrder}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(keyFigure)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(keyFigure)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="px-5 py-4 text-sm text-gray-500">
                    Aucun chiffre clé enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer ce chiffre clé ?"
        description={toDelete ? `« ${toDelete.label} » sera définitivement supprimé.` : undefined}
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
