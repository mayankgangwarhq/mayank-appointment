import * as XLSX from "xlsx";
import type { SerializedAppointment } from "../models/appointment.model.js";

export type ExportFilter =
  | "ALL"
  | "PENDING"
  | "CONFIRMED"
  | "DECLINED"
  | "CANCELLED";

const SHEET_NAME_MAP: Record<ExportFilter, string> = {
  ALL: "All Appointments",
  PENDING: "Pending Appointments",
  CONFIRMED: "Confirmed Appointments",
  DECLINED: "Declined Appointments",
  CANCELLED: "Cancelled Appointments",
};

const EXCEL_HEADERS = [
  "Booking ID",
  "Full Name",
  "WhatsApp Number",
  "Email Address",
  "Company",
  "Meeting Purpose",
  "Appointment Date",
  "Appointment Time",
  "Meeting Mode",
  "Meeting Agenda",
  "Booking Status",
  "Booking Created At",
];

function parseIsoDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
}

export function formatTimeDisplay(time24: string): string {
  if (!/^\d{2}:\d{2}$/.test(time24)) return time24 || "-";
  const [hStr, mStr] = time24.split(":");
  const hour = Number(hStr);
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, "0")}:${mStr} ${period}`;
}

export function generateAppointmentsWorkbookBytes(
  appointments: SerializedAppointment[],
  filter: ExportFilter = "ALL"
): Uint8Array {
  const rows: (string | Date)[][] = [EXCEL_HEADERS];

  for (const item of appointments) {
    const parsedPreferredDate = item.preferredDate
      ? parseIsoDateOnly(item.preferredDate)
      : null;

    rows.push([
      item.bookingId,
      item.fullName,
      item.whatsappNumber,
      item.email || "-",
      item.company || "-",
      item.meetingPurpose,
      parsedPreferredDate ?? (item.preferredDate || "-"),
      item.preferredTime ? formatTimeDisplay(item.preferredTime) : "-",
      item.meetingMode,
      item.meetingAgenda || "-",
      item.status,
      new Date(item.createdAt),
    ]);
  }

  const worksheet = XLSX.utils.aoa_to_sheet(rows, { cellDates: true });

  const totalRows = rows.length;
  for (let r = 1; r < totalRows; r++) {
    const dateCellRef = XLSX.utils.encode_cell({ r, c: 6 });
    const dateCell = worksheet[dateCellRef];
    if (dateCell && dateCell.t === "d") {
      dateCell.z = "yyyy-mm-dd";
    }

    const createdCellRef = XLSX.utils.encode_cell({ r, c: 11 });
    const createdCell = worksheet[createdCellRef];
    if (createdCell && createdCell.t === "d") {
      createdCell.z = "yyyy-mm-dd hh:mm";
    }
  }

  const lastColLetter = XLSX.utils.encode_col(EXCEL_HEADERS.length - 1);
  const lastRowNumber = Math.max(totalRows, 1);
  worksheet["!autofilter"] = {
    ref: `A1:${lastColLetter}${lastRowNumber}`,
  };

  worksheet["!cols"] = EXCEL_HEADERS.map((header, colIdx) => {
    let maxLen = header.length;
    for (let r = 1; r < totalRows; r++) {
      const val = rows[r][colIdx];
      const text =
        val instanceof Date ? "2026-12-04 19:00" : String(val ?? "");
      if (text.length > maxLen) {
        maxLen = text.length;
      }
    }
    const clamped = Math.min(Math.max(maxLen + 4, 14), 48);
    return { wch: clamped };
  });
  worksheet["!rows"] = [{ hpt: 24 }];

  const workbook = XLSX.utils.book_new();
  const sheetName = SHEET_NAME_MAP[filter] ?? "Appointments";
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const output = XLSX.write(workbook, {
    type: "array",
    bookType: "xlsx",
    cellDates: true,
  }) as ArrayBuffer | number[] | Uint8Array;

  return output instanceof Uint8Array
    ? output
    : new Uint8Array(output);
}
