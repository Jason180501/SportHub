import {
  competitionById,
  compareSeasons,
  isAllowedSeason,
  type SportId,
} from "@/data/catalog";
import { activeQuery, type Filters } from "@/lib/filters";
import {
  CRICKET_BATTING_FIELDS,
  CRICKET_BOWLING_FIELDS,
  CRICKET_INNINGS_FIELDS,
  CRICKET_MATCH_FIELDS,
  F1_FIELDS,
  SOCCER_FIELDS,
  TENNIS_MATCH_FIELDS,
  TENNIS_SET_FIELDS,
  type TableName,
} from "@/lib/fields";
import { seasonListed, tables } from "@/lib/store";
import type { Row } from "@/lib/types";

const SESSION_ORDER: Record<string, number> = {
  qualifying: 0,
  sprint_qualifying: 1,
  sprint: 2,
  race: 3,
};

export function browseFields(sport: SportId): readonly string[] {
  if (sport === "soccer") return SOCCER_FIELDS;
  if (sport === "cricket") return CRICKET_MATCH_FIELDS;
  if (sport === "f1") return F1_FIELDS;
  return TENNIS_MATCH_FIELDS;
}

export function seasonIsOpen(
  sport: SportId,
  competitionId: string,
  season: string,
): boolean {
  return (
    competitionById(competitionId)?.sport === sport &&
    isAllowedSeason(competitionId, season) &&
    seasonListed(sport, competitionId, season)
  );
}

function includesText(value: Row[string], query: string): boolean {
  return typeof value === "string" && value.toLowerCase().includes(query);
}

function soccerVisible(row: Row): boolean {
  return !(row.status === "abandoned" && row.result == null);
}

export function cricketMatchesView(
  row: Row,
  competitionId: string,
  season?: string,
): boolean {
  if (competitionId === "world-test-championship") {
    if (row.match_class !== "test" || row.wtc_cycle == null) return false;
    return season ? row.wtc_cycle === season : true;
  }
  if (
    competitionId === "icc-cricket-world-cup" ||
    competitionId === "icc-champions-trophy" ||
    competitionId === "icc-t20-world-cup"
  ) {
    if (row.tournament_id !== competitionId) return false;
    return season ? row.season === season : true;
  }
  if (row.competition_id !== competitionId) return false;
  return season ? row.season === season : true;
}

function matchesQuery(sport: SportId, row: Row, query: string | null): boolean {
  if (!query) return true;
  const needle = query.toLowerCase();
  if (sport === "soccer") {
    return includesText(row.home_team, needle) || includesText(row.away_team, needle);
  }
  if (sport === "cricket") {
    return includesText(row.team_1, needle) || includesText(row.team_2, needle);
  }
  if (sport === "f1") {
    return (
      includesText(row.driver_name, needle) ||
      includesText(row.constructor_name, needle)
    );
  }
  return (
    includesText(row.player_1_name, needle) || includesText(row.player_2_name, needle)
  );
}

function matchesSportFilters(sport: SportId, row: Row, filters: Filters): boolean {
  if (sport === "soccer") {
    if (filters.result && row.result !== filters.result) return false;
    if (filters.decided_by && row.decided_by !== filters.decided_by) return false;
  }
  if (sport === "cricket" && filters.method && row.method !== filters.method) {
    return false;
  }
  if (sport === "f1" && filters.session && row.session !== filters.session) {
    return false;
  }
  if (sport === "tennis") {
    if (filters.draw && row.draw !== filters.draw) return false;
    if (filters.round && row.round_code !== filters.round) return false;
  }
  return true;
}

function dateValue(sport: SportId, row: Row): string | null {
  const value =
    sport === "cricket"
      ? row.start_date
      : sport === "tennis"
        ? row.match_date
        : sport === "f1"
          ? row.session_date
          : row.date;
  return typeof value === "string" ? value : null;
}

function idValue(sport: SportId, row: Row): string {
  const value = sport === "f1" ? row.result_id : row.match_id;
  return typeof value === "string" ? value : "";
}

function compareWithin(
  sport: SportId,
  a: Row,
  b: Row,
  dir: "asc" | "desc",
): number {
  if (sport === "f1") return compareF1(a, b);
  const aDate = dateValue(sport, a);
  const bDate = dateValue(sport, b);
  if (aDate === null && bDate !== null) return 1;
  if (aDate !== null && bDate === null) return -1;
  if (aDate && bDate && aDate !== bDate) {
    const cmp = aDate < bDate ? -1 : 1;
    return dir === "desc" ? -cmp : cmp;
  }
  return idValue(sport, a).localeCompare(idValue(sport, b));
}

function compareF1(a: Row, b: Row): number {
  const round = Number(a.round) - Number(b.round);
  if (round !== 0) return round;
  const session =
    (SESSION_ORDER[String(a.session)] ?? 9) - (SESSION_ORDER[String(b.session)] ?? 9);
  if (session !== 0) return session;
  const position = (row: Row) => {
    if (typeof row.finish_position === "number") return row.finish_position;
    if (typeof row.qualifying_position === "number") return row.qualifying_position;
    return 9999;
  };
  const pos = position(a) - position(b);
  if (pos !== 0) return pos;
  return String(a.driver_id).localeCompare(String(b.driver_id));
}

function seasonOf(sport: SportId, row: Row, competitionId?: string): string {
  if (sport === "cricket" && competitionId === "world-test-championship") {
    return typeof row.wtc_cycle === "string" ? row.wtc_cycle : String(row.season);
  }
  return String(row.season);
}

function sortRows(
  sport: SportId,
  rows: Row[],
  filters: Filters,
  mode: "season" | "dataset",
  competitionId?: string,
): Row[] {
  return [...rows].sort((a, b) => {
    if (mode === "dataset") {
      const seasonCmp = compareSeasons(
        seasonOf(sport, b, competitionId),
        seasonOf(sport, a, competitionId),
      );
      if (seasonCmp !== 0) return seasonCmp;
    }
    return compareWithin(sport, a, b, filters.dir);
  });
}

function baseRows(sport: SportId): Row[] {
  if (sport === "soccer") return tables.soccer_matches.filter(soccerVisible);
  if (sport === "cricket") return tables.cricket_matches;
  if (sport === "f1") return tables.f1_session_results;
  return tables.tennis_matches;
}

function inCompetition(sport: SportId, row: Row, competitionId: string, season?: string): boolean {
  if (sport === "cricket") return cricketMatchesView(row, competitionId, season);
  if (sport === "f1") {
    return competitionId === "world-championship" && (!season || row.season === season);
  }
  if (sport === "tennis") {
    if (row.tournament_id !== competitionId) return false;
    return season ? row.season === season : true;
  }
  if (row.competition_id !== competitionId) return false;
  return season ? row.season === season : true;
}

export function seasonRows(
  sport: SportId,
  competitionId: string,
  season: string,
  filters: Filters,
): { all: Row[]; filtered: Row[] } {
  const all = sortRows(
    sport,
    baseRows(sport).filter((row) => inCompetition(sport, row, competitionId, season)),
    { ...filters, dir: filters.dir },
    "season",
  );
  const query = activeQuery(filters);
  const filtered = sortRows(
    sport,
    all.filter(
      (row) => matchesQuery(sport, row, query) && matchesSportFilters(sport, row, filters),
    ),
    filters,
    "season",
  );
  return { all, filtered };
}

export function datasetRows(
  sport: SportId,
  filters: Filters,
): { all: Row[]; filtered: Row[] } {
  const all = sortRows(sport, baseRows(sport), filters, "dataset", filters.competition);
  const query = activeQuery(filters);
  const filtered = sortRows(
    sport,
    all.filter((row) => {
      if (filters.competition && !inCompetition(sport, row, filters.competition, filters.season)) {
        return false;
      }
      if (!filters.competition && filters.season) {
        if (sport === "cricket") {
          const cycle = row.wtc_cycle === filters.season;
          const calendar = row.season === filters.season;
          if (!cycle && !calendar) return false;
        } else if (row.season !== filters.season) {
          return false;
        }
      }
      return matchesQuery(sport, row, query) && matchesSportFilters(sport, row, filters);
    }),
    filters,
    "dataset",
    filters.competition,
  );
  return { all, filtered };
}

export type ExportTable = { name: TableName; fields: readonly string[]; rows: Row[] };

function childRows(table: Row[], matchIds: Set<string>): Row[] {
  return table.filter((row) => matchIds.has(String(row.match_id)));
}

export function seasonBundle(
  sport: SportId,
  competitionId: string,
  season: string,
): ExportTable[] {
  if (sport === "soccer") {
    return [
      {
        name: "soccer_matches",
        fields: SOCCER_FIELDS,
        rows: tables.soccer_matches.filter((row) =>
          inCompetition(sport, row, competitionId, season),
        ),
      },
    ];
  }
  if (sport === "cricket") {
    const matches = tables.cricket_matches.filter((row) =>
      cricketMatchesView(row, competitionId, season),
    );
    const ids = new Set(matches.map((row) => String(row.match_id)));
    return [
      { name: "cricket_matches", fields: CRICKET_MATCH_FIELDS, rows: matches },
      {
        name: "cricket_innings",
        fields: CRICKET_INNINGS_FIELDS,
        rows: childRows(tables.cricket_innings, ids),
      },
      {
        name: "cricket_batting",
        fields: CRICKET_BATTING_FIELDS,
        rows: childRows(tables.cricket_batting, ids),
      },
      {
        name: "cricket_bowling",
        fields: CRICKET_BOWLING_FIELDS,
        rows: childRows(tables.cricket_bowling, ids),
      },
    ];
  }
  if (sport === "f1") {
    return [
      {
        name: "f1_session_results",
        fields: F1_FIELDS,
        rows: tables.f1_session_results.filter((row) => row.season === season),
      },
    ];
  }
  const matches = tables.tennis_matches.filter(
    (row) => row.tournament_id === competitionId && row.season === season,
  );
  const ids = new Set(matches.map((row) => String(row.match_id)));
  return [
    { name: "tennis_matches", fields: TENNIS_MATCH_FIELDS, rows: matches },
    {
      name: "tennis_sets",
      fields: TENNIS_SET_FIELDS,
      rows: tables.tennis_sets.filter((row) => ids.has(String(row.match_id))),
    },
  ];
}

export function findMatch(
  sport: SportId,
  competitionId: string,
  season: string,
  eventId: string,
): Row | undefined {
  return seasonRows(sport, competitionId, season, {
    q: "",
    dir: "asc",
  }).all.find((row) => String(row.match_id) === eventId);
}

export function f1RoundRows(season: string, round: number): Row[] {
  return tables.f1_session_results
    .filter((row) => row.season === season && Number(row.round) === round)
    .sort(compareF1);
}

export type RoundSummary = {
  round: number;
  grandPrix: string;
  circuit: string;
  date: string | null;
  winner: string | null;
  session: string;
};

export function f1Rounds(season: string, filters: Filters): RoundSummary[] {
  const rows = tables.f1_session_results.filter((row) => row.season === season);
  const query = activeQuery(filters);
  const rounds = new Map<number, Row[]>();
  for (const row of rows) {
    const round = Number(row.round);
    const group = rounds.get(round) ?? [];
    group.push(row);
    rounds.set(round, group);
  }
  const summaries: RoundSummary[] = [];
  for (const [round, group] of [...rounds.entries()].sort((a, b) => a[0] - b[0])) {
    if (filters.session && !group.some((row) => row.session === filters.session)) continue;
    if (query && !group.some((row) => matchesQuery("f1", row, query))) continue;
    const focus = filters.session ?? "race";
    const sessionRows = group.filter((row) => row.session === focus);
    const winner = sessionRows.find((row) => row.finish_position === 1 || row.qualifying_position === 1);
    const dated = sessionRows[0] ?? group[0];
    summaries.push({
      round,
      grandPrix: String(dated?.grand_prix ?? ""),
      circuit: String(dated?.circuit ?? ""),
      date: typeof dated?.session_date === "string" ? dated.session_date : null,
      winner: winner ? String(winner.driver_name) : null,
      session: focus,
    });
  }
  return summaries;
}

export function f1SeasonHasRows(season: string): boolean {
  return tables.f1_session_results.some((row) => row.season === season);
}
