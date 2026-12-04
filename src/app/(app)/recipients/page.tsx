"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { PageHeader } from "@/components/layout/page-header";
import {
  createDeliveryRecipient,
  deleteDeliveryRecipient,
  listDeliveryRecipients,
  updateDeliveryRecipient,
} from "@/lib/api/recipients";
import { extractErrorMessage } from "@/lib/api/client";
import { DeliveryRecipient } from "@/lib/types/recipients";

const recipientSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  type: z.string().optional(),
  location: z.string().optional(),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  active: z.boolean(),
});
type RecipientFormValues = z.infer<typeof recipientSchema>;

const DEFAULTS: RecipientFormValues = {
  name: "",
  type: "",
  location: "",
  contactName: "",
  contactPhone: "",
  active: true,
};

export default function RecipientsPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<DeliveryRecipient | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(0);
  const [recipientToDelete, setRecipientToDelete] = useState<DeliveryRecipient | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["delivery-recipients", page],
    queryFn: () => listDeliveryRecipients(page, 20),
  });

  // Toutes les catégories déjà utilisées, en suggestions (le champ reste du texte libre).
  const { data: allRecipients } = useQuery({
    queryKey: ["delivery-recipients", "all"],
    queryFn: () => listDeliveryRecipients(0, 500),
  });
  const typeSuggestions = useMemo(
    () => [...new Set((allRecipients?.items ?? []).map((r) => r.type).filter((t): t is string => !!t))],
    [allRecipients],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RecipientFormValues>({
    resolver: zodResolver(recipientSchema),
    defaultValues: DEFAULTS,
  });

  const mutation = useMutation({
    mutationFn: (values: RecipientFormValues) => {
      const input = {
        name: values.name,
        type: values.type || undefined,
        location: values.location || undefined,
        contactName: values.contactName || undefined,
        contactPhone: values.contactPhone || undefined,
        active: values.active,
      };
      return editing ? updateDeliveryRecipient(editing.id, input) : createDeliveryRecipient(input);
    },
    onSuccess: () => {
      toast.success(editing ? "Destinataire mis à jour" : "Destinataire créé");
      queryClient.invalidateQueries({ queryKey: ["delivery-recipients"] });
      setShowForm(false);
      setEditing(null);
      reset(DEFAULTS);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDeliveryRecipient,
    onSuccess: () => {
      toast.success("Destinataire supprimé");
      queryClient.invalidateQueries({ queryKey: ["delivery-recipients"] });
      setRecipientToDelete(null);
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error, "Échec de la suppression"));
      setRecipientToDelete(null);
    },
  });

  function openCreate() {
    setEditing(null);
    reset(DEFAULTS);
    setShowForm(true);
  }

  function openEdit(recipient: DeliveryRecipient) {
    setEditing(recipient);
    reset({
      name: recipient.name,
      type: recipient.type ?? "",
      location: recipient.location ?? "",
      contactName: recipient.contactName ?? "",
      contactPhone: recipient.contactPhone ?? "",
      active: recipient.active,
    });
    setShowForm(true);
  }

  return (
    <div>
      <PageHeader
        title="Destinataires (écoles, DPE, DCE)"
        description="Référentiel à remplir une fois — resélectionnable ensuite lors de la création d'un bon de livraison, au lieu de retaper le nom à chaque fois."
        actions={
          <Button onClick={() => (showForm ? setShowForm(false) : openCreate())}>
            {showForm ? "Fermer" : "Nouveau destinataire"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier le destinataire" : "Nouveau destinataire"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => mutation.mutate(values))}
              className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
            >
              <div>
                <Label htmlFor="recipient-name">Nom</Label>
                <Input id="recipient-name" {...register("name")} placeholder="Ex. École primaire de Kankan-centre" />
                {errors.name ? <p className="mt-1 text-xs text-error-500">{errors.name.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="recipient-type">Type</Label>
                <Input
                  id="recipient-type"
                  list="recipient-type-suggestions"
                  {...register("type")}
                  placeholder="Ex. École primaire, DPE, DCE…"
                />
                <datalist id="recipient-type-suggestions">
                  {typeSuggestions.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
              <div>
                <Label htmlFor="recipient-location">Localisation</Label>
                <Input id="recipient-location" {...register("location")} placeholder="Ex. Kankan, Kankan-centre" />
              </div>
              <div>
                <Label htmlFor="recipient-contact-name">Contact (nom, optionnel)</Label>
                <Input id="recipient-contact-name" {...register("contactName")} />
              </div>
              <div>
                <Label htmlFor="recipient-contact-phone">Téléphone contact (optionnel)</Label>
                <Input id="recipient-contact-phone" {...register("contactPhone")} />
              </div>
              <div className="flex items-center gap-2">
                <input id="recipient-active" type="checkbox" {...register("active")} className="h-4 w-4" />
                <Label htmlFor="recipient-active" className="mb-0">Actif</Label>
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
                {["Nom", "Type", "Localisation", "Contact", "Statut", ""].map((label) => (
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
                  <TableCell colSpan={6} className="px-5 py-4 text-sm text-gray-500">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : null}
              {data?.items.map((recipient) => (
                <TableRow key={recipient.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{recipient.name}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{recipient.type ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{recipient.location ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {recipient.contactName ? `${recipient.contactName}${recipient.contactPhone ? ` — ${recipient.contactPhone}` : ""}` : "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge label={recipient.active ? "Actif" : "Inactif"} tone={recipient.active ? "success" : "neutral"} />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(recipient)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setRecipientToDelete(recipient)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-4 text-sm text-gray-500">
                    Aucun destinataire enregistré.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
        {data ? (
          <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalItems} onPageChange={setPage} />
        ) : null}
      </Card>

      <ConfirmDialog
        isOpen={recipientToDelete !== null}
        title="Supprimer ce destinataire ?"
        description={recipientToDelete ? `"${recipientToDelete.name}" sera définitivement supprimé.` : undefined}
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => recipientToDelete && deleteMutation.mutate(recipientToDelete.id)}
        onCancel={() => setRecipientToDelete(null)}
      />
    </div>
  );
}
