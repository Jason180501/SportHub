import type { SportId } from "@/data/catalog";

export type Filters = {
  q: string;
  season?: string;
  competition?: string;
  result?: string;
  decided_by?: string;
  method?: string;
  session?: string;
  draw?: string;
  round?: string;
  dir: "asc" | "desc";
};

export type SearchParams = Record<string, string | string[] | undefined>;

const KEYS = [
  "q",
  "season",
  "competition",
  "result",
  "decided_by",
  "method",
  "session",
  "draw",
  "round",
  "dir",
] as const;

function one(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return undefined;
  return raw;
}

export function readFilters(input: SearchParams | URLSearchParams): Filters {
  const get = (key: string) => {
    if (input instanceof URLSearchParams) return one(input.get(key) ?? undefined);
    return one(input[key]);
  };
  return {
    q: get("q") ?? "",
    season: get("season"),
    competition: get("competition"),
    result: get("result"),
    decided_by: get("decided_by"),
    method: get("method"),
    session: get("session"),
    draw: get("draw"),
    round: get("round"),
    dir: get("dir") === "desc" ? "desc" : "asc",
  };
}

export function activeQuery(filters: Filters): string | null {
  return filters.q.length >= 2 ? filters.q : null;
}

export type FilterOption = { value: string; label: string };

export type FilterDef = {
  param: keyof Filters;
  label: string;
  options: FilterOption[];
};

const SOCCER_FILTERS: FilterDef[] = [
  {
    param: "result",
    label: "Result",
    options: [
      { value: "home_win", label: "Home win" },
      { value: "away_win", label: "Away win" },
      { value: "draw", label: "Draw" },
    ],
  },
  {
    param: "decided_by",
    label: "Decided by",
    options: [
      { value: "regulation", label: "Regulation" },
      { value: "extra_time", label: "Extra time" },
      { value: "penalties", label: "Penalties" },
      { value: "awarded", label: "Awarded" },
    ],
  },
];

const CRICKET_FILTERS: FilterDef[] = [
  {
    param: "method",
    label: "Method",
    options: [
      { value: "normal", label: "Normal" },
      { value: "dls", label: "DLS" },
      { value: "super_over", label: "Super over" },
      { value: "tie", label: "Tie" },
      { value: "draw", label: "Draw" },
      { value: "no_result", label: "No result" },
    ],
  },
];

const F1_FILTERS: FilterDef[] = [
  {
    param: "session",
    label: "Session",
    options: [
      { value: "qualifying", label: "Qualifying" },
      { value: "sprint_qualifying", label: "Sprint qualifying" },
      { value: "sprint", label: "Sprint" },
      { value: "race", label: "Race" },
    ],
  },
];

const TENNIS_FILTERS: FilterDef[] = [
  {
    param: "draw",
    label: "Draw",
    options: [
      { value: "mens_singles", label: "Men's singles" },
      { value: "womens_singles", label: "Women's singles" },
    ],
  },
  {
    param: "round",
    label: "Round",
    options: [
      { value: "R128", label: "Round of 128" },
      { value: "R64", label: "Round of 64" },
      { value: "R32", label: "Round of 32" },
      { value: "R16", label: "Round of 16" },
      { value: "QF", label: "Quarter-final" },
      { value: "SF", label: "Semi-final" },
      { value: "F", label: "Final" },
    ],
  },
];

export function sportFilters(sport: SportId): FilterDef[] {
  if (sport === "soccer") return SOCCER_FILTERS;
  if (sport === "cricket") return CRICKET_FILTERS;
  if (sport === "f1") return F1_FILTERS;
  return TENNIS_FILTERS;
}

export function filtersActive(filters: Filters, includeScope: boolean): boolean {
  if (activeQuery(filters)) return true;
  if (filters.dir === "desc") return true;
  for (const key of [
    "result",
    "decided_by",
    "method",
    "session",
    "draw",
    "round",
  ] as const) {
    if (filters[key]) return true;
  }
  if (includeScope && (filters.competition || filters.season)) return true;
  return false;
}

export function downloadSearch(
  filters: Filters,
  locked?: { competition?: string; season?: string },
): string {
  const params = new URLSearchParams();
  const competition = locked?.competition ?? filters.competition;
  const season = locked?.season ?? filters.season;
  if (competition) params.set("competition", competition);
  if (season) params.set("season", season);
  if (filters.q) params.set("q", filters.q);
  for (const key of KEYS) {
    if (key === "q" || key === "season" || key === "competition" || key === "dir") {
      continue;
    }
    const value = filters[key];
    if (typeof value === "string" && value) params.set(key, value);
  }
  if (filters.dir === "desc") params.set("dir", "desc");
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function filteredFilename(
  sport: string,
  filters: Filters,
  extension: "csv" | "json",
  locked?: { competition?: string; season?: string },
): string {
  const competition = locked?.competition ?? filters.competition;
  const season = locked?.season ?? filters.season;
  if (competition && season) {
    return `pitchbook-${sport}-${competition}-${season}.${extension}`;
  }
  return `pitchbook-${sport}-filtered.${extension}`;
}
