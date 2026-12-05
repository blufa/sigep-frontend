"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import dayjs from "dayjs";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { deleteContactSubmission, listContactSubmissions } from "@/lib/api/content";
import { extractErrorMessage } from "@/lib/api/client";
import { ContactSubmission } from "@/lib/types/content";

export default function ContactSubmissionsPage() {
  const queryClient = useQueryClient();
  const [toDelete, setToDelete] = useState<ContactSubmission | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["content-contact-submissions"], queryFn: listContactSubmissions });

  const deleteMutation = useMutation({
    mutationFn: deleteContactSubmission,
    onSuccess: () => {
      toast.success("Message supprimé");
      queryClient.invalidateQueries({ queryKey: ["content-contact-submissions"] });
      setToDelete(null);
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error, "Échec de la suppression"));
      setToDelete(null);
    },
  });

  return (
    <div>
      <PageHeader
        title="Messages reçus"
        description="Messages envoyés via le formulaire de contact du site vitrine."
      />

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800">
              <TableRow>
                {["Reçu le", "Nom", "Contact", "Sujet", "Message", ""].map((label) => (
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
              {data?.map((submission) => (
                <TableRow key={submission.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {dayjs(submission.receivedAt).format("DD/MM/YYYY HH:mm")}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{submission.name}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {submission.email ? <div>{submission.email}</div> : null}
                    {submission.phone ? <div>{submission.phone}</div> : null}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{submission.subject ?? "—"}</TableCell>
                  <TableCell className="max-w-xs px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    <p className="line-clamp-2">{submission.message}</p>
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <Button variant="outline" size="sm" onClick={() => setToDelete(submission)}>
                      Supprimer
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-4 text-sm text-gray-500">
                    Aucun message reçu.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Supprimer ce message ?"
        description={toDelete ? `Le message de « ${toDelete.name} » sera définitivement supprimé.` : undefined}
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
