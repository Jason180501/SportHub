import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { SportId } from "@/data/catalog";
import { compareSeasons } from "@/data/catalog";
import type { TableName } from "@/lib/fields";
import type { Row } from "@/lib/types";

function readSeed<T>(file: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), "data", "seed", file), "utf8")) as T;
}

export type Manifest = {
  mode: "seed" | "full";
  spec_clock: string;
  spec_timezone: string;
  generated_at: string;
  sports: Record<string, { competitions: Record<string, string[]> }>;
};

export const manifest = JSON.parse(
  readFileSync(join(process.cwd(), "data", "manifest.json"), "utf8"),
) as Manifest;

export const tables: Record<TableName, Row[]> = {
  soccer_matches: readSeed<Row[]>("soccer_matches.json"),
  cricket_matches: readSeed<Row[]>("cricket_matches.json"),
  cricket_innings: readSeed<Row[]>("cricket_innings.json"),
  cricket_batting: readSeed<Row[]>("cricket_batting.json"),
  cricket_bowling: readSeed<Row[]>("cricket_bowling.json"),
  f1_session_results: readSeed<Row[]>("f1_session_results.json"),
  tennis_matches: readSeed<Row[]>("tennis_matches.json"),
  tennis_sets: readSeed<Row[]>("tennis_sets.json"),
};

export function manifestSeasons(sport: SportId, competitionId: string): string[] {
  const seasons = manifest.sports[sport]?.competitions[competitionId] ?? [];
  return [...seasons].sort(compareSeasons);
}

export function latestManifestSeason(
  sport: SportId,
  competitionId: string,
): string | undefined {
  const seasons = manifestSeasons(sport, competitionId);
  return seasons.at(-1);
}

export function seasonListed(
  sport: SportId,
  competitionId: string,
  season: string,
): boolean {
  return manifestSeasons(sport, competitionId).includes(season);
}
