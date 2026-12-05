"use client";

import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./date-picker.css";

interface DatePickerProps {
  id?: string;
  /** "YYYY-MM-DD" — même format que les <input type="date"> natifs qu'il remplace. */
  value: string;
  onChange: (value: string) => void;
  /** "YYYY-MM-DD" — bornes optionnelles, grisées et non cliquables dans le calendrier. */
  minDateStr?: string;
  maxDateStr?: string;
  /** Grise et désactive samedi/dimanche dans le calendrier — activé par défaut car ce composant a
   * été introduit pour empêcher de choisir un jour non ouvrable sur le filtre des pointages. */
  excludeWeekends?: boolean;
  placeholder?: string;
}

function parseDate(value: string): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DatePicker({
  id,
  value,
  onChange,
  minDateStr,
  maxDateStr,
  excludeWeekends = true,
  placeholder,
}: DatePickerProps) {
  return (
    <ReactDatePicker
      id={id}
      selected={parseDate(value)}
      onChange={(date: Date | null) => onChange(date ? formatDate(date) : "")}
      dateFormat="dd/MM/yyyy"
      placeholderText={placeholder}
      minDate={(minDateStr ? parseDate(minDateStr) : undefined) ?? undefined}
      maxDate={(maxDateStr ? parseDate(maxDateStr) : new Date()) ?? undefined}
      filterDate={excludeWeekends ? (date) => date.getDay() !== 0 && date.getDay() !== 6 : undefined}
      isClearable
      className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10"
    />
  );
}
