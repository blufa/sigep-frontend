"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectSearch } from "@/components/ui/select-search";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { createOrgUnit, deleteOrgUnit, listOrgUnits, updateOrgUnit } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { OrgUnit } from "@/lib/types/content";

const schema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  type: z.string().optional(),
  attributions: z.string().optional(),
  parentId: z.string().optional(),
  sortOrder: z.number().int().min(0),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = { name: "", type: "", attributions: "", parentId: "", sortOrder: 0 };

const textareaClass =
  "h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10";

export default function OrgUnitsPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<OrgUnit | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<OrgUnit | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-org-units"], queryFn: listOrgUnits });

  const parentOptions = useMemo(
    () =>
      (data ?? [])
        .filter((unit) => unit.id !== editing?.id)
        .map((unit) => ({ value: String(unit.id), label: unit.name })),
    [data, editing],
  );

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const input = {
        name: values.name,
        type: values.type || undefined,
        attributions: values.attributions || undefined,
        parentId: values.parentId ? Number(values.parentId) : null,
        sortOrder: values.sortOrder,
      };
      return editing ? updateOrgUnit(editing.id, input) : createOrgUnit(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Unité mise à jour" : "Unité créée");
      queryClient.invalidateQueries({ queryKey: ["content-org-units"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOrgUnit,
    onSuccess: () => {
      toast.success("Unité supprimée");
      queryClient.invalidateQueries({ queryKey: ["content-org-units"] });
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

  function openEdit(orgUnit: OrgUnit) {
    setEditing(orgUnit);
    reset({
      name: orgUnit.name,
      type: orgUnit.type ?? "",
      attributions: orgUnit.attributions ?? "",
      parentId: orgUnit.parentId ? String(orgUnit.parentId) : "",
      sortOrder: orgUnit.sortOrder,
    });
    setShowForm(true);
  }

  function parentName(parentId: number | null): string {
    if (!parentId) return "—";
    return data?.find((u) => u.id === parentId)?.name ?? "—";
  }

  return (
    <div>
      <PageHeader
        title="Organisation"
        description="Organigramme affiché sur la page Organisation du site vitrine."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouvelle unité"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier l'unité" : "Nouvelle unité"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="name">Nom</Label>
                  <Input id="name" {...register("name")} />
                  {errors.name ? <p className="mt-1 text-xs text-error-500">{errors.name.message}</p> : null}
                </div>
                <div>
                  <Label htmlFor="type">Type</Label>
                  <Input id="type" {...register("type")} placeholder="Ex. Direction, Service…" />
                </div>
                <div>
                  <Label htmlFor="sortOrder">Ordre d&apos;affichage</Label>
                  <Input id="sortOrder" type="number" {...register("sortOrder", { valueAsNumber: true })} />
                </div>
              </div>
              <div>
                <Label htmlFor="parentId">Unité parente</Label>
                <Controller
                  name="parentId"
                  control={control}
                  render={({ field }) => (
                    <SelectSearch
                      id="parentId"
                      options={parentOptions}
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      emptyLabel="— Aucune (unité racine) —"
                    />
                  )}
                />
              </div>
              <div>
                <Label htmlFor="attributions">Attributions</Label>
                <textarea id="attributions" rows={3} className={textareaClass} {...register("attributions")} />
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
                {["Nom", "Type", "Unité parente", "Ordre", ""].map((label) => (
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
              {data?.map((orgUnit) => (
                <TableRow key={orgUnit.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{orgUnit.name}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{orgUnit.type ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {parentName(orgUnit.parentId)}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{orgUnit.sortOrder}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(orgUnit)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(orgUnit)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="px-5 py-4 text-sm text-gray-500">
                    Aucune unité enregistrée.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer cette unité ?"
        description={toDelete ? `« ${toDelete.name} » sera définitivement supprimée.` : undefined}
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
