import { http } from "@/lib/api/client";
import { PageResponse } from "@/lib/types/pagination";
import { Leave, LeaveInput, LeaveStatus } from "@/lib/types/leave";

export async function listLeaves(params: { employeeId?: number; status?: LeaveStatus; page?: number; size?: number } = {}): Promise<
  PageResponse<Leave>
> {
  const { data } = await http.get<PageResponse<Leave>>("/leaves", {
    params: { page: 0, size: 20, ...params },
  });
  return data;
}

export async function createLeave(input: LeaveInput): Promise<Leave> {
  const { data } = await http.post<Leave>("/leaves", input);
  return data;
}

export async function approveLeave(id: number): Promise<Leave> {
  const { data } = await http.put<Leave>(`/leaves/${id}/approve`);
  return data;
}

export async function rejectLeave(id: number): Promise<Leave> {
  const { data } = await http.put<Leave>(`/leaves/${id}/reject`);
  return data;
}

export async function cancelLeave(id: number): Promise<void> {
  await http.delete(`/leaves/${id}`);
}
