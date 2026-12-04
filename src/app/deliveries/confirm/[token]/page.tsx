"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import dayjs from "dayjs";
import { CheckCircle2, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/ui/signature-pad";
import { confirmDelivery, getDeliveryByToken } from "@/lib/api/public-deliveries";
import { extractErrorMessage } from "@/lib/api/client";

const textareaClass =
  "h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10";

export default function ConfirmDeliveryPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const queryClient = useQueryClient();

  const [recipientName, setRecipientName] = useState("");
  const [receivedByLine, setReceivedByLine] = useState<Record<number, number>>({});
  const [discrepancyNote, setDiscrepancyNote] = useState("");
  const [signature, setSignature] = useState<string | null>(null);

  const { data: delivery, isLoading, isError } = useQuery({
    queryKey: ["public-delivery", token],
    queryFn: () => getDeliveryByToken(token),
    retry: false,
  });

  const confirmMutation = useMutation({
    mutationFn: () => {
      if (!delivery) throw new Error("Bon introuvable");
      const receivedLines = delivery.lines.map((line) => ({
        lineId: line.id,
        quantityReceived: receivedByLine[line.id] ?? line.quantityShipped,
      }));
      return confirmDelivery(token, {
        recipientName,
        signatureReceptionnaire: signature ?? "",
        receivedLines,
        discrepancyNote: discrepancyNote || undefined,
      });
    },
    onSuccess: () => {
      toast.success("Réception confirmée — merci");
      queryClient.invalidateQueries({ queryKey: ["public-delivery", token] });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de la confirmation")),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!recipientName.trim()) {
      toast.error("Votre nom est requis");
      return;
    }
    if (!signature) {
      toast.error("La signature est requise");
      return;
    }
    confirmMutation.mutate();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-950">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-theme-lg dark:bg-gray-900">
        {isLoading ? (
          <p className="text-center text-sm text-gray-500">Chargement…</p>
        ) : isError || !delivery ? (
          <div className="py-8 text-center">
            <p className="text-sm text-gray-500">
              Ce bon de livraison est introuvable — vérifiez le lien ou contactez le SNIESM.
            </p>
          </div>
        ) : delivery.status !== "EN_TRANSIT" ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-success-500" />
            <h1 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">Réception déjà confirmée</h1>
            <p className="text-sm text-gray-500">
              Confirmée le {delivery.confirmedAt ? dayjs(delivery.confirmedAt).format("DD/MM/YYYY à HH:mm") : "—"} par{" "}
              {delivery.recipientName ?? "—"}.
            </p>
            {delivery.status === "ECART_SIGNALE" ? (
              <p className="mt-2 text-sm text-error-500">Un écart a été signalé sur cette livraison.</p>
            ) : null}
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center gap-3">
              <PackageCheck className="h-8 w-8 text-brand-500" />
              <div>
                <h1 className="text-lg font-semibold text-gray-800 dark:text-white/90">Confirmation de réception</h1>
                <p className="text-sm text-gray-500">Bon n° {delivery.id} — {delivery.destinationName}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <Label className="mb-2">Articles attendus — indiquez la quantité réellement reçue</Label>
                <div className="space-y-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                  {delivery.lines.map((line) => (
                    <div key={line.id} className="flex items-center justify-between gap-3">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {line.itemName} <span className="text-gray-400">({line.quantityShipped} expédié(s))</span>
                      </span>
                      <Input
                        type="number"
                        min={0}
                        className="w-24"
                        value={receivedByLine[line.id] ?? line.quantityShipped}
                        onChange={(e) =>
                          setReceivedByLine((current) => ({ ...current, [line.id]: Number(e.target.value) }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="recipient-name">Votre nom (directeur/réceptionnaire)</Label>
                <Input id="recipient-name" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
              </div>

              <div>
                <Label htmlFor="discrepancy-note">Remarque (optionnel — ex. carton endommagé)</Label>
                <textarea
                  id="discrepancy-note"
                  rows={2}
                  className={textareaClass}
                  value={discrepancyNote}
                  onChange={(e) => setDiscrepancyNote(e.target.value)}
                />
              </div>

              <SignaturePad label="Votre signature" value={signature} onChange={setSignature} />

              <Button type="submit" disabled={confirmMutation.isPending} className="w-full">
                Confirmer la réception
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
