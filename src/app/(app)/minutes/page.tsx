"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import dayjs from "dayjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PdfPreviewModal } from "@/components/ui/pdf-preview-modal";
import { SignaturePad } from "@/components/ui/signature-pad";
import {
  createMinutes,
  deleteMinutes,
  getMinutesPdfBlobUrl,
  listMinutes,
  updateMinutes,
} from "@/lib/api/minutes";
import { listMeetings } from "@/lib/api/meetings";
import { extractErrorMessage } from "@/lib/api/client";
import { Minutes, MinutesInput, MinutesPoint } from "@/lib/types/minutes";

const textareaClass =
  "h-auto w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10";

const emptyPoint: MinutesPoint = { titre: "", discussion: "", decision: "" };

export default function MinutesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Minutes | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Minutes | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const [meetingId, setMeetingId] = useState("");
  const [fin, setFin] = useState("");
  const [president, setPresident] = useState("");
  const [secretaire, setSecretaire] = useState("");
  /** Invités de la réunion sélectionnée présents à la séance — {@link absentIds} ne contient que
   * les exceptions marquées absentes, tous les autres invités sont considérés présents. */
  const [absentIds, setAbsentIds] = useState<number[]>([]);
  const [points, setPoints] = useState<MinutesPoint[]>([{ ...emptyPoint }]);
  const [divers, setDivers] = useState("");
  const [signatureSecretaire, setSignatureSecretaire] = useState<string | null>(null);
  const [signaturePresident, setSignaturePresident] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["minutes", page],
    queryFn: () => listMinutes(page, 20),
  });

  const { data: meetings } = useQuery({
    queryKey: ["meetings", "minutes"],
    queryFn: () => listMeetings(0, 200),
  });

  const meetingOptions = useMemo(() => meetings?.items ?? [], [meetings]);
  const selectedMeeting = useMemo(
    () => meetingOptions.find((m) => String(m.id) === meetingId) ?? null,
    [meetingOptions, meetingId],
  );
  const attendees = selectedMeeting?.attendees ?? [];

  function setAttendeeAbsent(employeeId: number, absent: boolean) {
    setAbsentIds((current) =>
      absent ? (current.includes(employeeId) ? current : [...current, employeeId]) : current.filter((id) => id !== employeeId),
    );
  }

  function resetForm() {
    setMeetingId("");
    setFin("");
    setPresident("");
    setSecretaire("");
    setAbsentIds([]);
    setPoints([{ ...emptyPoint }]);
    setDivers("");
    setSignatureSecretaire(null);
    setSignaturePresident(null);
  }

  function openCreate() {
    setEditing(null);
    resetForm();
    setShowForm(true);
  }

  function openEdit(minutes: Minutes) {
    setEditing(minutes);
    setMeetingId(String(minutes.meetingId));
    setFin(minutes.fin ? minutes.fin.slice(0, 5) : "");
    setPresident(minutes.president ?? "");
    setSecretaire(minutes.secretaire ?? "");
    const meeting = meetingOptions.find((m) => m.id === minutes.meetingId);
    const idByName = new Map((meeting?.attendees ?? []).map((a) => [a.fullName, a.employeeId]));
    const absentIdsFromNames = minutes.absents.map((name) => idByName.get(name)).filter((id): id is number => id !== undefined);
    setAbsentIds(absentIdsFromNames);
    setPoints(minutes.points.length > 0 ? minutes.points : [{ ...emptyPoint }]);
    setDivers(minutes.divers ?? "");
    setSignatureSecretaire(minutes.signatureSecretaire);
    setSignaturePresident(minutes.signaturePresident);
    setShowForm(true);
  }

  function addPoint() {
    setPoints((current) => [...current, { ...emptyPoint }]);
  }

  function removePoint(index: number) {
    setPoints((current) => current.filter((_, i) => i !== index));
  }

  function updatePoint(index: number, field: keyof MinutesPoint, value: string) {
    setPoints((current) => current.map((point, i) => (i === index ? { ...point, [field]: value } : point)));
  }

  async function openPreview(id: number) {
    setIsPreviewOpen(true);
    try {
      const url = await getMinutesPdfBlobUrl(id);
      setPdfUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return url;
      });
    } catch (error) {
      toast.error(extractErrorMessage(error, "Impossible de générer le PDF du procès-verbal"));
      setIsPreviewOpen(false);
    }
  }

  const saveMutation = useMutation({
    mutationFn: (input: MinutesInput) => (editing ? updateMinutes(editing.id, input) : createMinutes(input)),
    onSuccess: async (saved) => {
      toast.success(editing ? "Procès-verbal mis à jour" : "Procès-verbal enregistré");
      queryClient.invalidateQueries({ queryKey: ["minutes"] });
      setShowForm(false);
      setEditing(null);
      await openPreview(saved.id);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement du procès-verbal")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteMinutes(id),
    onSuccess: () => {
      toast.success("Procès-verbal supprimé");
      queryClient.invalidateQueries({ queryKey: ["minutes"] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de la suppression")),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!meetingId) {
      toast.error("La réunion associée est requise");
      return;
    }
    const validPoints = points.filter((p) => p.titre.trim().length > 0);
    const presents = attendees.filter((a) => !absentIds.includes(a.employeeId)).map((a) => a.fullName);
    const absents = attendees.filter((a) => absentIds.includes(a.employeeId)).map((a) => a.fullName);
    saveMutation.mutate({
      meetingId: Number(meetingId),
      fin: fin || undefined,
      president: president.trim() || undefined,
      secretaire: secretaire.trim() || undefined,
      presents,
      absents,
      points: validPoints,
      divers: divers.trim() || undefined,
      signatureSecretaire,
      signaturePresident,
    });
  }

  function handleClosePreview() {
    setIsPreviewOpen(false);
  }

  function handleDownloadPdf() {
    if (!pdfUrl) return;
    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = "pv-reunion.pdf";
    link.click();
  }

  return (
    <div>
      <PageHeader
        title="Procès-verbaux de réunion"
        description="PV lié à une réunion programmée — numéro, objet, date et lieu sont repris automatiquement."
        actions={
          <Button
            onClick={() => {
              if (showForm) {
                setShowForm(false);
              } else {
                openCreate();
              }
            }}
          >
            {showForm ? "Fermer" : "Nouveau PV"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editing ? "Modifier le procès-verbal" : "Nouveau procès-verbal"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="pv-meeting">Réunion</Label>
                <Select
                  id="pv-meeting"
                  value={meetingId}
                  onChange={(e) => {
                    setMeetingId(e.target.value);
                    setAbsentIds([]);
                  }}
                  disabled={editing !== null}
                >
                  <option value="">Sélectionner une réunion…</option>
                  {meetingOptions.map((meeting) => (
                    <option key={meeting.id} value={meeting.id}>
                      {meeting.title} — {dayjs(meeting.scheduledAt).format("DD/MM/YYYY HH:mm")}
                    </option>
                  ))}
                </Select>
                {selectedMeeting ? (
                  <p className="mt-1 text-xs text-gray-400">
                    Lieu : {selectedMeeting.location ?? "—"} — {selectedMeeting.attendees.length} invité(s)
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="pv-fin">Heure de fin</Label>
                  <Input id="pv-fin" type="time" value={fin} onChange={(e) => setFin(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="pv-president">Président de séance</Label>
                  <Input id="pv-president" value={president} onChange={(e) => setPresident(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="pv-secretaire">Secrétaire de séance</Label>
                  <Input id="pv-secretaire" value={secretaire} onChange={(e) => setSecretaire(e.target.value)} />
                </div>
              </div>

              <div>
                <Label className="mb-2">Participants — invités de la réunion sélectionnée</Label>
                {attendees.length === 0 ? (
                  <p className="rounded-lg border border-gray-200 p-3 text-sm text-gray-500 dark:border-gray-800">
                    Choisissez une réunion pour afficher ses invités.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200 p-3 sm:grid-cols-2 dark:border-gray-800">
                    {attendees.map((attendee) => {
                      const absent = absentIds.includes(attendee.employeeId);
                      return (
                        <div key={attendee.employeeId} className="flex items-center justify-between gap-2">
                          <span className="text-sm text-gray-700 dark:text-gray-300">{attendee.fullName}</span>
                          <div className="flex shrink-0 overflow-hidden rounded-md border border-gray-300 text-xs">
                            <button
                              type="button"
                              onClick={() => setAttendeeAbsent(attendee.employeeId, false)}
                              className={`px-2 py-1 ${!absent ? "bg-brand-500 text-white" : "text-gray-600"}`}
                            >
                              Présent
                            </button>
                            <button
                              type="button"
                              onClick={() => setAttendeeAbsent(attendee.employeeId, true)}
                              className={`px-2 py-1 ${absent ? "bg-error-500 text-white" : "text-gray-600"}`}
                            >
                              Absent
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label className="mb-0">Ordre du jour</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addPoint}>
                    + Ajouter un point
                  </Button>
                </div>
                <div className="space-y-3">
                  {points.map((point, index) => (
                    <div key={index} className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="text-sm font-semibold text-brand-600">{index + 1}.</span>
                        <Input
                          value={point.titre}
                          onChange={(e) => updatePoint(index, "titre", e.target.value)}
                          placeholder="Intitulé du point"
                          className="flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => removePoint(index)}
                          title="Supprimer"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-gray-300 text-error-500 hover:bg-gray-100"
                        >
                          ×
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        className={`${textareaClass} mb-2 bg-white`}
                        placeholder="Synthèse des échanges"
                        value={point.discussion}
                        onChange={(e) => updatePoint(index, "discussion", e.target.value)}
                      />
                      <textarea
                        rows={2}
                        className={`${textareaClass} bg-white`}
                        placeholder="Décision(s) / recommandation(s)"
                        value={point.decision}
                        onChange={(e) => updatePoint(index, "decision", e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="pv-divers">Divers</Label>
                <textarea id="pv-divers" rows={2} className={textareaClass} value={divers} onChange={(e) => setDivers(e.target.value)} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SignaturePad label="Secrétaire de séance" value={signatureSecretaire} onChange={setSignatureSecretaire} />
                <SignaturePad label="Président de séance" value={signaturePresident} onChange={setSignaturePresident} />
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  {editing ? "Enregistrer" : "Enregistrer et générer le PDF"}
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
                {["N°", "Réunion", "Date", "Lieu", ""].map((label) => (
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
              {data?.items.map((minutes) => (
                <TableRow key={minutes.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">{minutes.numero}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{minutes.meetingTitle}</TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {dayjs(minutes.date).format("DD/MM/YYYY")}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{minutes.lieu ?? "—"}</TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openPreview(minutes.id)}>
                        Aperçu PDF
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openEdit(minutes)}>
                        Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setDeleteTarget(minutes)}>
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="px-5 py-4 text-sm text-gray-500">
                    Aucun procès-verbal enregistré.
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
        isOpen={deleteTarget !== null}
        title="Supprimer ce procès-verbal ?"
        description={deleteTarget ? `Le PV n° ${deleteTarget.numero} sera définitivement supprimé.` : undefined}
        confirmLabel="Supprimer"
        danger
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />

      <PdfPreviewModal
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
        pdfUrl={pdfUrl}
        title="Procès-verbal de réunion"
        onDownload={handleDownloadPdf}
      />
    </div>
  );
}
