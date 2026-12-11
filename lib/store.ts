import cricketBatting from "@/data/seed/cricket_batting.json";
import cricketBowling from "@/data/seed/cricket_bowling.json";
import cricketInnings from "@/data/seed/cricket_innings.json";
import cricketMatches from "@/data/seed/cricket_matches.json";
import f1Results from "@/data/seed/f1_session_results.json";
import soccerMatches from "@/data/seed/soccer_matches.json";
import tennisMatches from "@/data/seed/tennis_matches.json";
import tennisSets from "@/data/seed/tennis_sets.json";
import manifestJson from "@/data/manifest.json";
import type { SportId } from "@/data/catalog";
import { compareSeasons } from "@/data/catalog";
import type { TableName } from "@/lib/fields";
import type { Row } from "@/lib/types";

export type Manifest = {
  mode: "seed" | "full";
  spec_clock: string;
  spec_timezone: string;
  generated_at: string;
  sports: Record<string, { competitions: Record<string, string[]> }>;
};

export const manifest = manifestJson as Manifest;

export const tables: Record<TableName, Row[]> = {
  soccer_matches: soccerMatches as unknown as Row[],
  cricket_matches: cricketMatches as unknown as Row[],
  cricket_innings: cricketInnings as unknown as Row[],
  cricket_batting: cricketBatting as unknown as Row[],
  cricket_bowling: cricketBowling as unknown as Row[],
  f1_session_results: f1Results as unknown as Row[],
  tennis_matches: tennisMatches as unknown as Row[],
  tennis_sets: tennisSets as unknown as Row[],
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
