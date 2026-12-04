export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

/** Demande de congé d'un employé — toujours créée en attente, approuvée ou refusée par le DG.
 * Pendant un congé approuvé, l'employé n'est pas compté absent ni notifié par le cron d'absence
 * (voir page Pointage, statut "En congé"). */
export interface Leave {
  id: number;
  employeeId: number;
  matricule: string | null;
  employeeFullName: string | null;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: LeaveStatus;
  requestedAt: string;
  decidedAt: string | null;
}

export interface LeaveInput {
  employeeId: number;
  startDate: string;
  endDate: string;
  reason?: string;
}
