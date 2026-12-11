export const SPORT_IDS = ["soccer", "cricket", "f1", "tennis"] as const;

export type SportId = (typeof SPORT_IDS)[number];

export type SeasonRule =
  | { kind: "split"; from: number; to: number }
  | { kind: "years"; from: number; to: number; except?: readonly string[] }
  | { kind: "list"; keys: readonly string[] };

export type Competition = {
  id: string;
  sport: SportId;
  name: string;
  kind: string;
  targetWindow: string;
  rule: SeasonRule;
};

export type Sport = {
  id: SportId;
  name: string;
  scope: string;
  coverage: string;
};

export const SPORTS: readonly Sport[] = [
  {
    id: "soccer",
    name: "Soccer",
    scope:
      "Club leagues and international tournaments from the 2015/16 season, with the score and the team stats recorded for each match.",
    coverage: "2015-16 through 2026-27",
  },
  {
    id: "cricket",
    name: "Cricket",
    scope:
      "Men's Tests, one-day internationals, and T20 internationals from August 2015, the ICC events in that window, and the IPL from 2016.",
    coverage: "August 2015 through the latest date on file. IPL 2016–2026.",
  },
  {
    id: "f1",
    name: "Formula 1",
    scope:
      "The Formula 1 World Championship from 2015: qualifying, sprints, and the race classification.",
    coverage: "2015 through 2026",
  },
  {
    id: "tennis",
    name: "Tennis",
    scope:
      "The four Grand Slams from the 2015 Australian Open. Men's and women's singles, main draw, set by set.",
    coverage: "2015 Australian Open through the 2026 US Open",
  },
];

const split = (from: number, to: number): SeasonRule => ({
  kind: "split",
  from,
  to,
});
const years = (
  from: number,
  to: number,
  except?: readonly string[],
): SeasonRule => ({ kind: "years", from, to, except });
const list = (keys: readonly string[]): SeasonRule => ({ kind: "list", keys });

export const COMPETITIONS: readonly Competition[] = [
  {
    id: "uefa-nations-league",
    sport: "soccer",
    name: "UEFA Nations League",
    kind: "International",
    targetWindow: "2018-19, 2020-21, 2022-23, 2024-25, 2026-27",
    rule: list(["2018-19", "2020-21", "2022-23", "2024-25", "2026-27"]),
  },
  {
    id: "fifa-world-cup",
    sport: "soccer",
    name: "FIFA World Cup",
    kind: "International finals",
    targetWindow: "2018, 2022, 2026",
    rule: list(["2018", "2022", "2026"]),
  },
  {
    id: "copa-america",
    sport: "soccer",
    name: "Copa América",
    kind: "International finals",
    targetWindow: "2016, 2019, 2021, 2024",
    rule: list(["2016", "2019", "2021", "2024"]),
  },
  {
    id: "uefa-european-championship",
    sport: "soccer",
    name: "UEFA European Championship",
    kind: "International finals",
    targetWindow: "2016, 2020, 2024",
    rule: list(["2016", "2020", "2024"]),
  },
  {
    id: "international-friendlies",
    sport: "soccer",
    name: "International friendlies",
    kind: "International",
    targetWindow: "2015-16 through the current season",
    rule: split(2015, 2026),
  },
  {
    id: "uefa-champions-league",
    sport: "soccer",
    name: "UEFA Champions League",
    kind: "Club",
    targetWindow: "2015-16 through the current season",
    rule: split(2015, 2026),
  },
  {
    id: "uefa-europa-league",
    sport: "soccer",
    name: "UEFA Europa League",
    kind: "Club",
    targetWindow: "2015-16 through the current season",
    rule: split(2015, 2026),
  },
  {
    id: "uefa-conference-league",
    sport: "soccer",
    name: "UEFA Conference League",
    kind: "Club",
    targetWindow: "2021-22 through the current season",
    rule: split(2021, 2026),
  },
  {
    id: "premier-league",
    sport: "soccer",
    name: "Premier League",
    kind: "Club league",
    targetWindow: "2015-16 through the current season",
    rule: split(2015, 2026),
  },
  {
    id: "la-liga",
    sport: "soccer",
    name: "La Liga",
    kind: "Club league",
    targetWindow: "2015-16 through the current season",
    rule: split(2015, 2026),
  },
  {
    id: "bundesliga",
    sport: "soccer",
    name: "Bundesliga",
    kind: "Club league",
    targetWindow: "2015-16 through the current season",
    rule: split(2015, 2026),
  },
  {
    id: "serie-a",
    sport: "soccer",
    name: "Serie A",
    kind: "Club league",
    targetWindow: "2015-16 through the current season",
    rule: split(2015, 2026),
  },
  {
    id: "ligue-1",
    sport: "soccer",
    name: "Ligue 1",
    kind: "Club league",
    targetWindow: "2015-16 through the current season",
    rule: split(2015, 2026),
  },
  {
    id: "test",
    sport: "cricket",
    name: "Tests",
    kind: "International",
    targetWindow: "2015 through 2026",
    rule: years(2015, 2026),
  },
  {
    id: "odi",
    sport: "cricket",
    name: "One-day internationals",
    kind: "International",
    targetWindow: "2015 through 2026",
    rule: years(2015, 2026),
  },
  {
    id: "t20i",
    sport: "cricket",
    name: "T20 internationals",
    kind: "International",
    targetWindow: "2015 through 2026",
    rule: years(2015, 2026),
  },
  {
    id: "icc-cricket-world-cup",
    sport: "cricket",
    name: "ICC Cricket World Cup",
    kind: "Tournament",
    targetWindow: "2019, 2023",
    rule: list(["2019", "2023"]),
  },
  {
    id: "icc-champions-trophy",
    sport: "cricket",
    name: "ICC Champions Trophy",
    kind: "Tournament",
    targetWindow: "2017, 2025",
    rule: list(["2017", "2025"]),
  },
  {
    id: "icc-t20-world-cup",
    sport: "cricket",
    name: "ICC T20 World Cup",
    kind: "Tournament",
    targetWindow: "2016, 2021, 2022, 2024, 2026",
    rule: list(["2016", "2021", "2022", "2024", "2026"]),
  },
  {
    id: "world-test-championship",
    sport: "cricket",
    name: "World Test Championship",
    kind: "Championship",
    targetWindow: "2019-21, 2021-23, 2023-25, 2025-27",
    rule: list(["2019-21", "2021-23", "2023-25", "2025-27"]),
  },
  {
    id: "indian-premier-league",
    sport: "cricket",
    name: "Indian Premier League",
    kind: "Franchise",
    targetWindow: "2016 through 2026",
    rule: years(2016, 2026),
  },
  {
    id: "world-championship",
    sport: "f1",
    name: "FIA Formula 1 World Championship",
    kind: "World Championship",
    targetWindow: "2015 through 2026",
    rule: years(2015, 2026),
  },
  {
    id: "australian-open",
    sport: "tennis",
    name: "Australian Open",
    kind: "Grand Slam",
    targetWindow: "2015 through 2026",
    rule: years(2015, 2026),
  },
  {
    id: "roland-garros",
    sport: "tennis",
    name: "Roland Garros",
    kind: "Grand Slam",
    targetWindow: "2015 through 2026",
    rule: years(2015, 2026),
  },
  {
    id: "wimbledon",
    sport: "tennis",
    name: "Wimbledon",
    kind: "Grand Slam",
    targetWindow: "2015 through 2026, except 2020",
    rule: years(2015, 2026, ["2020"]),
  },
  {
    id: "us-open",
    sport: "tennis",
    name: "US Open",
    kind: "Grand Slam",
    targetWindow: "2015 through 2026",
    rule: years(2015, 2026),
  },
];

export function isSport(value: string): value is SportId {
  return (SPORT_IDS as readonly string[]).includes(value);
}

export function sportById(id: string): Sport | undefined {
  return SPORTS.find((sport) => sport.id === id);
}

export function competitionsFor(sport: SportId): Competition[] {
  return COMPETITIONS.filter((competition) => competition.sport === sport);
}

export function competitionById(id: string): Competition | undefined {
  return COMPETITIONS.find((competition) => competition.id === id);
}

export function competitionName(id: string, season?: string): string {
  const competition = competitionById(id);
  if (!competition) return id;
  if (id === "uefa-conference-league") {
    if (season && season < "2024-25") return "UEFA Europa Conference League";
    return "UEFA Conference League";
  }
  return competition.name;
}

const LOADED_LEAGUES = new Set([
  "premier-league",
  "la-liga",
  "bundesliga",
  "serie-a",
  "ligue-1",
]);

export function sampleCaption(competition: Competition, seasons: readonly string[] = []): string {
  if (LOADED_LEAGUES.has(competition.id) && seasons.length > 1) {
    const span = `${seasons[0]} through ${seasons[seasons.length - 1]}`;
    if (competition.id === "premier-league") {
      return `Played matches ${span}. Possession, cards, fouls, offsides, tackles, interceptions, and formations come from the Premier League match feed. Player of the match and managers are not published there.`;
    }
    return `Played matches ${span}. Scores, fouls, and cards are filled. Possession, offsides, tackles, interceptions, formations, managers, and player of the match are not in this source.`;
  }
  return `Sample seed. Target coverage is ${competition.targetWindow}.`;
}

export function seasonKeys(rule: SeasonRule): string[] {
  if (rule.kind === "list") return [...rule.keys];
  if (rule.kind === "years") {
    const keys: string[] = [];
    for (let year = rule.from; year <= rule.to; year += 1) {
      const key = String(year);
      if (!rule.except?.includes(key)) keys.push(key);
    }
    return keys;
  }
  const keys: string[] = [];
  for (let year = rule.from; year <= rule.to; year += 1) {
    keys.push(`${year}-${String(year + 1).slice(-2)}`);
  }
  return keys;
}

export function isAllowedSeason(competitionId: string, season: string): boolean {
  const competition = competitionById(competitionId);
  if (!competition) return false;
  return seasonKeys(competition.rule).includes(season);
}

export function seasonStart(key: string): number {
  const year = Number(key.slice(0, 4));
  return Number.isFinite(year) ? year : 0;
}

export function compareSeasons(a: string, b: string): number {
  const diff = seasonStart(a) - seasonStart(b);
  return diff === 0 ? a.localeCompare(b) : diff;
}

export const ATTRIBUTION: Record<SportId, string> = {
  soccer:
    "Premier League match feed for that league's scores and team stats. football-data.co.uk for La Liga, Bundesliga, Serie A, and Ligue 1 scores, fouls, and cards. International competitions are still a sample.",
  cricket:
    "Upstream for a later ingest: Cricsheet. This table transcribes match, innings, and card rows, not a ball-by-ball feed.",
  f1: "Upstream for a later ingest: Jolpica-F1. This table is a small transcription of session results, not that feed.",
  tennis:
    "Upstream for a later ingest: public slam main-draw files. This table is a small transcription, not those repositories.",
};
