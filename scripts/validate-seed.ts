import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  COMPETITIONS,
  competitionName,
  isAllowedSeason,
  type SportId,
} from "../data/catalog";
import { TABLE_FIELDS, type TableName } from "../lib/fields";
import {
  expectedCricketResult,
  expectedFinalSetRule,
  expectedTennisScore,
  round2,
} from "../lib/format";
import type { Row } from "../lib/types";

const root = fileURLToPath(new URL("..", import.meta.url));
const errors: string[] = [];

function fail(message: string) {
  errors.push(message);
}

function load(name: string): Row[] {
  const path = join(root, "data/seed", `${name}.json`);
  const rows = JSON.parse(readFileSync(path, "utf8")) as Row[];
  if (!Array.isArray(rows)) fail(`${name} is not an array`);
  return rows;
}

function checkKeys(name: TableName, rows: Row[]) {
  const fields = [...TABLE_FIELDS[name]];
  rows.forEach((row, index) => {
    const keys = Object.keys(row);
    if (keys.join(",") !== fields.join(",")) {
      fail(`${name}[${index}] keys differ from the spec order`);
    }
    for (const field of fields) {
      if (!Object.hasOwn(row, field)) fail(`${name}[${index}] missing ${field}`);
    }
  });
}

function unique(name: string, rows: Row[], field: string) {
  const seen = new Set<string>();
  for (const row of rows) {
    const id = String(row[field]);
    if (seen.has(id)) fail(`${name} duplicate ${field} ${id}`);
    seen.add(id);
  }
}

function formationOk(value: string): boolean {
  if (!/^[1-9](-[1-9])+$/.test(value)) return false;
  return value.split("-").reduce((sum, part) => sum + Number(part), 0) === 10;
}

const soccer = load("soccer_matches");
const cricket = load("cricket_matches");
const innings = load("cricket_innings");
const batting = load("cricket_batting");
const bowling = load("cricket_bowling");
const f1 = load("f1_session_results");
const tennis = load("tennis_matches");
const sets = load("tennis_sets");

checkKeys("soccer_matches", soccer);
checkKeys("cricket_matches", cricket);
checkKeys("cricket_innings", innings);
checkKeys("cricket_batting", batting);
checkKeys("cricket_bowling", bowling);
checkKeys("f1_session_results", f1);
checkKeys("tennis_matches", tennis);
checkKeys("tennis_sets", sets);

unique("soccer", soccer, "match_id");
unique("cricket", cricket, "match_id");
unique("innings", innings, "innings_id");
unique("batting", batting, "batting_id");
unique("bowling", bowling, "bowling_id");
unique("f1", f1, "result_id");
unique("tennis", tennis, "match_id");
unique("sets", sets, "set_id");

const counting = ["yellow_cards", "red_cards", "fouls", "offsides", "tackles", "interceptions"];

for (const row of soccer) {
  const id = String(row.match_id);
  if (row.competition !== competitionName(String(row.competition_id), String(row.season))) {
    fail(`${id} competition display name`);
  }
  if (!isAllowedSeason(String(row.competition_id), String(row.season))) {
    fail(`${id} season is outside the catalog`);
  }
  if (row.status === "played" || row.status === "awarded") {
    for (const field of ["home_goals", "away_goals", "home_goals_regulation", "away_goals_regulation", "result", "decided_by"]) {
      if (row[field] == null) fail(`${id} missing ${field}`);
    }
  }
  if (
    (row.decided_by === "regulation" || row.decided_by === "awarded") &&
    (row.home_goals !== row.home_goals_regulation || row.away_goals !== row.away_goals_regulation)
  ) {
    fail(`${id} regulation goals differ from the final score`);
  }
  if (row.decided_by === "extra_time") {
    if (row.home_goals_regulation !== row.away_goals_regulation) {
      fail(`${id} extra time should start from a level score`);
    }
    if (row.home_goals === row.away_goals || row.result === "draw") {
      fail(`${id} extra time needs a winner`);
    }
  }
  if (row.decided_by === "penalties") {
    if (row.result === "draw") fail(`${id} penalties cannot be a draw`);
    if (typeof row.home_shootout !== "number" || typeof row.away_shootout !== "number") {
      fail(`${id} shootout goals missing`);
    } else if (row.home_shootout === row.away_shootout) {
      fail(`${id} shootout totals are equal`);
    }
    if (row.home_goals !== row.away_goals || row.goal_difference !== 0) {
      fail(`${id} shootout goals leaked into the score`);
    }
  } else if (row.home_shootout != null || row.away_shootout != null) {
    fail(`${id} shootout goals set without a shootout`);
  }
  if (
    typeof row.home_goals === "number" &&
    typeof row.away_goals === "number" &&
    (row.goal_difference !== Math.abs(row.home_goals - row.away_goals) ||
      row.signed_goal_difference !== row.home_goals - row.away_goals)
  ) {
    fail(`${id} goal difference`);
  }
  for (const side of ["home_formation", "away_formation"] as const) {
    if (typeof row[side] === "string" && !formationOk(row[side])) fail(`${id} ${side}`);
  }
  for (const field of ["possession", "possession_home", "possession_away"] as const) {
    if (typeof row[field] === "number" && (row[field] < 0 || row[field] > 100)) {
      fail(`${id} ${field} out of range`);
    }
  }
  if (row.possession != null && row.possession !== row.possession_home) {
    fail(`${id} possession must equal possession_home`);
  }
  for (const stat of counting) {
    const total = row[stat];
    const home = row[`${stat}_home`];
    const away = row[`${stat}_away`];
    if (typeof home === "number" && typeof away === "number" && total !== home + away) {
      fail(`${id} ${stat} split`);
    }
    for (const value of [home, away]) {
      if (typeof value === "number" && value < 0) fail(`${id} negative ${stat}`);
      if ((stat === "yellow_cards" || stat === "red_cards") && typeof value === "number" && value > 30) {
        fail(`${id} ${stat} looks like a transcription error`);
      }
    }
  }
}

if (!soccer.some((row) => row.decided_by === "extra_time")) fail("seed needs an extra-time match");
if (!soccer.some((row) => row.decided_by === "penalties")) fail("seed needs a penalty shootout");
if (!soccer.some((row) => row.possession != null && row.yellow_cards != null)) {
  fail("seed needs a match with possession and cards");
}
if (!soccer.some((row) => row.round_code === "friendly" && row.possession == null && row.yellow_cards == null)) {
  fail("seed needs a friendly with null counting stats");
}

for (const row of cricket) {
  const id = String(row.match_id);
  if (!isAllowedSeason(String(row.competition_id), String(row.season))) {
    fail(`${id} season is outside the catalog`);
  }
  if (typeof row.tournament_id === "string" && !isAllowedSeason(row.tournament_id, String(row.season))) {
    fail(`${id} tournament season is outside the catalog`);
  }
  if (typeof row.wtc_cycle === "string" && !isAllowedSeason("world-test-championship", row.wtc_cycle)) {
    fail(`${id} wtc cycle is outside the catalog`);
  }
  const expected = expectedCricketResult(row);
  if (row.result_text !== expected) fail(`${id} result_text should be ${expected}`);
  if (["tie", "draw", "no_result"].includes(String(row.method)) && row.winner_team_id != null) {
    fail(`${id} winner set on a non-win`);
  }
}

const followed = new Map<string, number>();
for (const row of innings) {
  const overs = String(row.overs);
  const match = overs.match(/^(\d+)\.([0-5])$/);
  if (!match) fail(`${row.innings_id} overs ${overs}`);
  else if (Number(match[1]) * 6 + Number(match[2]) !== row.legal_balls) {
    fail(`${row.innings_id} legal_balls`);
  }
  if (typeof row.legal_balls === "number" && row.legal_balls > 0 && typeof row.runs === "number") {
    const rate = round2(row.runs / (row.legal_balls / 6));
    if (typeof row.run_rate !== "number" || Math.abs(row.run_rate - rate) > 0.011) {
      fail(`${row.innings_id} run_rate`);
    }
  }
  const parts = ["extras_bye", "extras_leg_bye", "extras_wide", "extras_no_ball", "extras_penalty"];
  if (parts.every((field) => typeof row[field] === "number")) {
    const sum = parts.reduce((total, field) => total + Number(row[field]), 0);
    if (row.extras_total !== sum) fail(`${row.innings_id} extras`);
  }
  const parent = cricket.find((match) => match.match_id === row.match_id);
  if (!parent) fail(`${row.innings_id} orphan innings`);
  if ((parent?.format === "test" || row.innings_kind === "super_over") && (row.powerplay_overs != null || row.powerplay_runs != null || row.powerplay_wickets != null)) {
    fail(`${row.innings_id} powerplay on a test or super over`);
  }
  if (row.followed_on === true) {
    followed.set(String(row.match_id), (followed.get(String(row.match_id)) ?? 0) + 1);
    if (parent?.format !== "test") fail(`${row.innings_id} follow-on outside a Test`);
  }
}
for (const [matchId, count] of followed) {
  if (count > 1) fail(`${matchId} has more than one follow-on`);
}
if (!innings.some((row) => row.powerplay_overs != null)) fail("seed needs a powerplay innings");
if (!innings.some((row) => cricket.find((match) => match.match_id === row.match_id)?.format === "test" && row.powerplay_overs == null)) {
  fail("seed needs a Test innings without a powerplay");
}
for (const table of [batting, bowling]) {
  for (const row of table) {
    if (!cricket.some((match) => match.match_id === row.match_id)) {
      fail(`${row.match_id} child row has no match`);
    }
  }
}
for (const row of batting) {
  if (row.dismissal === "did_not_bat" && (row.runs != null || row.balls != null)) {
    fail(`${row.batting_id} did_not_bat has counting stats`);
  }
}

const classes = new Set(cricket.map((row) => row.match_class));
for (const matchClass of ["test", "odi", "t20i", "ipl"]) {
  if (!classes.has(matchClass)) fail(`seed needs a ${matchClass} match`);
}

for (const row of f1) {
  const id = String(row.result_id);
  if (!isAllowedSeason("world-championship", String(row.season))) fail(`${id} season`);
  if (row.season === "2015" && (row.session === "sprint" || row.session === "sprint_qualifying")) {
    fail(`${id} 2015 has a sprint session`);
  }
  if ((row.session === "sprint" || row.session === "sprint_qualifying") && Number(row.season) >= 2023 && row.sets_race_grid !== false) {
    fail(`${id} sprint session sets the race grid`);
  }
  if (row.session === "qualifying" && row.sets_race_grid !== true && Number(row.season) >= 2023) {
    fail(`${id} qualifying should set the race grid`);
  }
  if (row.session === "qualifying" && row.season === "2015" && row.sets_race_grid !== true) {
    fail(`${id} 2015 qualifying should set the race grid`);
  }
  if (
    row.started_from === "grid" &&
    row.classified === true &&
    typeof row.grid === "number" &&
    typeof row.finish_position === "number" &&
    row.positions_gained !== row.grid - row.finish_position
  ) {
    fail(`${id} positions_gained`);
  }
  if (row.grid === 0) fail(`${id} grid 0 should be a pit-lane start`);
}
const raceKeys = new Set<string>();
for (const row of f1.filter((item) => item.session === "race" && item.fastest_lap === true)) {
  const key = `${row.season}-${row.round}`;
  if (raceKeys.has(key)) fail(`two fastest laps in ${key}`);
  raceKeys.add(key);
}
if (!f1.some((row) => row.season === "2015" && row.session === "race")) fail("seed needs a 2015 race");
if (!f1.some((row) => row.season === "2015" && row.session === "qualifying")) fail("seed needs 2015 qualifying");
if (!f1.some((row) => Number(row.season) >= 2023 && row.session === "sprint" && row.sets_race_grid === false)) {
  fail("seed needs a 2023+ sprint that does not set the grid");
}

const setsByMatch = new Map<string, Row[]>();
for (const set of sets) {
  const group = setsByMatch.get(String(set.match_id)) ?? [];
  group.push(set);
  setsByMatch.set(String(set.match_id), group);
}
for (const row of tennis) {
  const id = String(row.match_id);
  if (row.tournament_id === "wimbledon" && row.season === "2020") fail("Wimbledon 2020 is present");
  if (!isAllowedSeason(String(row.tournament_id), String(row.season))) fail(`${id} season`);
  if (row.winner_id !== row.player_1_id) fail(`${id} winner is not player 1`);
  if (row.final_set_rule !== expectedFinalSetRule(String(row.tournament_id), String(row.season))) {
    fail(`${id} final_set_rule`);
  }
  const matchSets = setsByMatch.get(id) ?? [];
  if (row.completion === "completed" && matchSets.length === 0) fail(`${id} completed match has no sets`);
  if (row.completion !== "walkover" && row.score_text !== expectedTennisScore(matchSets)) {
    fail(`${id} score_text should be ${expectedTennisScore(matchSets)}`);
  }
  for (const side of ["1", "2"] as const) {
    const saved = row[`p${side}_break_points_saved`];
    const faced = row[`p${side}_break_points_faced`];
    if (typeof saved === "number" && typeof faced === "number" && saved > faced) {
      fail(`${id} break points saved exceed faced`);
    }
  }
}
for (const slam of ["australian-open", "roland-garros", "wimbledon", "us-open"]) {
  if (!tennis.some((row) => row.tournament_id === slam)) fail(`seed needs a ${slam} match`);
}
if (!tennis.some((row) => row.draw === "mens_singles") || !tennis.some((row) => row.draw === "womens_singles")) {
  fail("seed needs a men's match and a women's match");
}
if (!tennis.some((row) => row.completion === "retirement")) fail("seed needs a retirement");
if (!tennis.some((row) => row.p1_aces == null && row.p2_aces == null)) fail("seed needs a match with null serve stats");
if (!tennis.some((row) => typeof row.p1_aces === "number")) fail("seed needs a match with serve stats");

const manifest = JSON.parse(readFileSync(join(root, "data/manifest.json"), "utf8")) as {
  mode: string;
  spec_clock: string;
  spec_timezone: string;
  sports: Record<string, { competitions: Record<string, string[]> }>;
};
if (manifest.mode !== "seed") fail("manifest mode must be seed for this build");
if (manifest.spec_clock !== "2026-12-11" || manifest.spec_timezone !== "Asia/Calcutta") {
  fail("manifest clock");
}

const present = {
  soccer: new Map<string, Set<string>>(),
  cricket: new Map<string, Set<string>>(),
  f1: new Map<string, Set<string>>(),
  tennis: new Map<string, Set<string>>(),
};
function add(sport: SportId, competition: string, season: string) {
  const set = present[sport].get(competition) ?? new Set<string>();
  set.add(season);
  present[sport].set(competition, set);
}
for (const row of soccer) add("soccer", String(row.competition_id), String(row.season));
for (const row of cricket) {
  add("cricket", String(row.competition_id), String(row.season));
  if (typeof row.tournament_id === "string") add("cricket", row.tournament_id, String(row.season));
  if (typeof row.wtc_cycle === "string") add("cricket", "world-test-championship", row.wtc_cycle);
}
for (const row of f1) add("f1", "world-championship", String(row.season));
for (const row of tennis) add("tennis", String(row.tournament_id), String(row.season));

for (const competition of COMPETITIONS) {
  const seasons = [...(present[competition.sport].get(competition.id) ?? [])].sort();
  const listed = [...(manifest.sports[competition.sport]?.competitions[competition.id] ?? [])].sort();
  if (seasons.length === 0) fail(`${competition.id} has no seed rows`);
  if (seasons.join(",") !== listed.join(",")) {
    fail(`${competition.id} manifest seasons ${listed.join(",")} != data ${seasons.join(",")}`);
  }
  for (const season of listed) {
    if (!isAllowedSeason(competition.id, season)) fail(`${competition.id} ${season} is not allowed`);
  }
}

const seedDir = join(root, "data/seed");
const bytes = readdirSync(seedDir).reduce((sum, file) => sum + statSync(join(seedDir, file)).size, 0);
// The five domestic leagues are the full played history from 2015-16, which the
// original 2 MB sample cap does not fit. Other sports are still the small seed.
if (bytes >= 40_000_000) fail(`seed is ${bytes} bytes`);

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Seed ok (${bytes} bytes).`);
