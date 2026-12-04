"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import dayjs from "dayjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SelectSearch } from "@/components/ui/select-search";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { approveLeave, cancelLeave, createLeave, listLeaves, rejectLeave } from "@/lib/api/leaves";
import { listEmployees } from "@/lib/api/employees";
import { extractErrorMessage } from "@/lib/api/client";
import { Leave, LeaveStatus } from "@/lib/types/leave";

const schema = z.object({
  employeeId: z.string().min(1, "L'employé est requis"),
  startDate: z.string().min(1, "La date de début est requise"),
  endDate: z.string().min(1, "La date de fin est requise"),
  reason: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const STATUS_LABEL: Record<LeaveStatus, string> = {
  PENDING: "En attente",
  APPROVED: "Approuvé",
  REJECTED: "Refusé",
};

export default function LeavesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState<LeaveStatus | "">("");

  const { data, isLoading } = useQuery({
    queryKey: ["leaves", page, statusFilter],
    queryFn: () => listLeaves({ page, size: 20, status: statusFilter || undefined }),
  });

  const { data: employees } = useQuery({
    queryKey: ["employees", "leaves"],
    queryFn: () => listEmployees(0, 200),
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { employeeId: "", startDate: "", endDate: "", reason: "" },
  });

  function openCreate() {
    reset({ employeeId: "", startDate: "", endDate: "", reason: "" });
    setShowForm(true);
  }

  const saveMutation = useMutation({
    mutationFn: (values: FormValues) =>
      createLeave({
        employeeId: Number(values.employeeId),
        startDate: values.startDate,
        endDate: values.endDate,
        reason: values.reason || undefined,
      }),
    onSuccess: () => {
      toast.success("Demande de congé enregistrée — en attente de validation du DG");
      queryClient.invalidateQueries({ queryKey: ["leaves"] });
      setShowForm(false);
      reset({ employeeId: "", startDate: "", endDate: "", reason: "" });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'enregistrement de la demande")),
  });

  const approveMutation = useMutation({
    mutationFn: approveLeave,
    onSuccess: () => {
      toast.success("Congé approuvé");
      queryClient.invalidateQueries({ queryKey: ["leaves"] });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec de l'approbation")),
  });

  const rejectMutation = useMutation({
    mutationFn: rejectLeave,
    onSuccess: () => {
      toast.success("Congé refusé");
      queryClient.invalidateQueries({ queryKey: ["leaves"] });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec du refus")),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelLeave,
    onSuccess: () => {
      toast.success("Demande retirée");
      queryClient.invalidateQueries({ queryKey: ["leaves"] });
    },
    onError: (error) => toast.error(extractErrorMessage(error, "Échec du retrait")),
  });

  function statusTone(status: LeaveStatus) {
    if (status === "APPROVED") return "success" as const;
    if (status === "REJECTED") return "danger" as const;
    return "accent" as const;
  }

  return (
    <div>
      <PageHeader
        title="Congés"
        description="Demande de congé soumise à la validation du DG — un congé approuvé n'est pas compté absent."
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
            {showForm ? "Fermer" : "Nouvelle demande"}
          </Button>
        }
      />

      {showForm ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Nouvelle demande de congé</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:items-end"
            >
              <div className="lg:col-span-2">
                <Label htmlFor="leave-employee">Employé</Label>
                <Controller
                  control={control}
                  name="employeeId"
                  render={({ field }) => (
                    <SelectSearch
                      id="leave-employee"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Rechercher un employé…"
                      options={(employees?.items ?? []).map((employee) => ({
                        value: String(employee.id),
                        label: `${employee.lastName} ${employee.firstName}`,
                      }))}
                    />
                  )}
                />
                {errors.employeeId ? <p className="mt-1 text-xs text-error-500">{errors.employeeId.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="leave-start">Du</Label>
                <Input id="leave-start" type="date" {...register("startDate")} />
                {errors.startDate ? <p className="mt-1 text-xs text-error-500">{errors.startDate.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="leave-end">Au</Label>
                <Input id="leave-end" type="date" {...register("endDate")} />
                {errors.endDate ? <p className="mt-1 text-xs text-error-500">{errors.endDate.message}</p> : null}
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <Label htmlFor="leave-reason">Motif (optionnel)</Label>
                <Input id="leave-reason" {...register("reason")} placeholder="Ex. Congé annuel, maladie…" />
              </div>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" disabled={isSubmitting}>
                  Soumettre la demande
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
        <div className="flex items-center justify-end border-b border-gray-100 px-5 py-3 dark:border-gray-800">
          <div className="w-48">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as LeaveStatus | "");
                setPage(0);
              }}
            >
              <option value="">Tous statuts</option>
              <option value="PENDING">En attente</option>
              <option value="APPROVED">Approuvé</option>
              <option value="REJECTED">Refusé</option>
            </Select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800">
              <TableRow>
                {["Employé", "Matricule", "Du", "Au", "Motif", "Statut", ""].map((label) => (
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
                  <TableCell colSpan={7} className="px-5 py-4 text-sm text-gray-500">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : null}
              {data?.items.map((leave: Leave) => (
                <TableRow key={leave.id}>
                  <TableCell className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">
                    {leave.employeeFullName ?? "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {leave.matricule ?? "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {dayjs(leave.startDate).format("DD/MM/YYYY")}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {dayjs(leave.endDate).format("DD/MM/YYYY")}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {leave.reason ?? "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusBadge label={STATUS_LABEL[leave.status]} tone={statusTone(leave.status)} />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    {leave.status === "PENDING" ? (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => approveMutation.mutate(leave.id)}>
                          Approuver
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => rejectMutation.mutate(leave.id)}>
                          Refuser
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => cancelMutation.mutate(leave.id)}>
                          Retirer
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">
                        {leave.decidedAt ? dayjs(leave.decidedAt).format("DD/MM/YYYY HH:mm") : "—"}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-5 py-4 text-sm text-gray-500">
                    Aucune demande de congé.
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
    </div>
  );
}
