import { strToU8, zipSync } from "fflate";
import type { SportId } from "@/data/catalog";
import { toCsv, toJson } from "@/lib/csv";
import { seasonBundle } from "@/lib/query";
import { manifest } from "@/lib/store";

export function seasonZip(
  sport: SportId,
  competitionId: string,
  season: string,
): Uint8Array {
  const files: Record<string, Uint8Array> = {
    "manifest.json": strToU8(`${JSON.stringify(manifest, null, 2)}\n`),
  };
  for (const table of seasonBundle(sport, competitionId, season)) {
    files[`${table.name}.csv`] = strToU8(toCsv(table.rows, table.fields));
    files[`${table.name}.json`] = strToU8(toJson(table.rows, table.fields));
  }
  return zipSync(files);
}
