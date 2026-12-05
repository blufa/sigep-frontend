"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { createAttribution, deleteAttribution, listAttributions, updateAttribution } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { Attribution } from "@/lib/types/content";

const schema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  description: z.string().min(1, "La description est requise"),
  sortOrder: z.number().int().min(0),
});
type FormValues = z.infer<typeof schema>;
const DEFAULTS: FormValues = { title: "", description: "", sortOrder: 0 };

const textareaClass =
  "h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10";

export default function AttributionsPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Attribution | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Attribution | null>(null);
  const [keyPoints, setKeyPoints] = useState<string[]>([]);

  const { data, isLoading } = useQuery({ queryKey: ["content-attributions"], queryFn: listAttributions });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const input = { ...values, keyPoints: keyPoints.filter((k) => k.trim() !== "") };
      return editing ? updateAttribution(editing.id, input) : createAttribution(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Mission mise à jour" : "Mission créée");
      queryClient.invalidateQueries({ queryKey: ["content-attributions"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
      setKeyPoints([]);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAttribution,
    onSuccess: () => {
      toast.success("Mission supprimée");
      queryClient.invalidateQueries({ queryKey: ["content-attributions"] });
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
    setKeyPoints([]);
    setShowForm(true);
  }

  function openEdit(attribution: Attribution) {
    setEditing(attribution);
    reset({ title: attribution.title, description: attribution.description, sortOrder: attribution.sortOrder });
    setKeyPoints(attribution.keyPoints);
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Missions et attributions"
        description="Alimente la page « Missions et attributions » et la section du même nom sur l'Accueil."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouvelle mission"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier la mission" : "Nouvelle mission"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
                <div className="sm:col-span-2">
                  <Label htmlFor="title">Titre</Label>
                  <Input id="title" {...register("title")} />
                  {errors.title ? <p className="mt-1 text-xs text-error-500">{errors.title.message}</p> : null}
                </div>
                <div>
                  <Label htmlFor="sortOrder">Ordre d&apos;affichage</Label>
                  <Input id="sortOrder" type="number" {...register("sortOrder", { valueAsNumber: true })} />
                </div>
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <textarea id="description" rows={3} className={textareaClass} {...register("description")} />
                {errors.description ? (
                  <p className="mt-1 text-xs text-error-500">{errors.description.message}</p>
                ) : null}
              </div>
              <div>
                <Label>Points clés</Label>
                <div className="space-y-2">
                  {keyPoints.map((point, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={point}
                        onChange={(e) => setKeyPoints(keyPoints.map((p, i) => (i === index ? e.target.value : p)))}
                        placeholder="Ex. Construction de nouvelles salles de classe"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setKeyPoints(keyPoints.filter((_, i) => i !== index))}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => setKeyPoints([...keyPoints, ""])}>
                    <Plus className="mr-1 h-4 w-4" /> Ajouter un point
                  </Button>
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
                {["Titre", "Points clés", "Ordre", ""].map((label) => (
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
              {data?.map((attribution) => (
                <TableRow key={attribution.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{attribution.title}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {attribution.keyPoints.length}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{attribution.sortOrder}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(attribution)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setToDelete(attribution)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="px-5 py-4 text-sm text-gray-500">
                    Aucune mission enregistrée.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer cette mission ?"
        description={toDelete ? `« ${toDelete.title} » sera définitivement supprimée.` : undefined}
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
