import type { Cell, Row } from "@/lib/types";

function csvCell(value: Cell | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : String(value);
  }
  if (/[",\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

export function toCsv(rows: Row[], fields: readonly string[]): string {
  const lines = [fields.join(",")];
  for (const row of rows) {
    lines.push(fields.map((field) => csvCell(row[field])).join(","));
  }
  return `${lines.join("\n")}\n`;
}

export function orderRow(row: Row, fields: readonly string[]): Row {
  const next: Row = {};
  for (const field of fields) next[field] = row[field] ?? null;
  return next;
}

export function toJson(rows: Row[], fields: readonly string[]): string {
  return `${JSON.stringify(rows.map((row) => orderRow(row, fields)))}\n`;
}
