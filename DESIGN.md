# Pitchbook

Product contract for a historical sports-results archive. This file is the source of truth for a later implementation. The application is not in this repository yet.

Pitchbook compiles mainstream results into pages you can browse and datasets you can download. It is an archive of played matches, not a live scoreboard, a betting product, or a social product.

The coverage windows below are the **target** of a full backfill. The first build ships a representative seed and must say so on screen. This document does not claim that 2015–present data is already loaded, and it does not contain real match scores.

## 1. How to use this spec

Read this file in order, then implement only what it specifies. Section 15 is the list of product decisions the user can still overturn. Until one of those is overturned, implement the decision as written.

Closed for the first build:

- Do not add accounts, auth, live scores, odds, comments, or notifications.
- Do not add statistics that are not named in the sport sections (no expected goals, shots, corners, soccer goalscorer log, soccer lineups, ball-by-ball, car telemetry, or practice sessions).
- Do not call a paid API at runtime. Do not block the build on an API key.
- Do not invent results to fill a season. Empty seed seasons stay empty, with the empty state in section 5.

Stack, if the user does not replace it: **Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui.** Dark theme only.

## 2. Product summary

| Item | Decision |
| --- | --- |
| Working name | Pitchbook |
| Sports | Soccer, cricket, Formula 1, tennis |
| Browse path | Sport → competition → season → results → detail |
| Dataset path | One dataset page per sport, with filters, plus a full competition-season export |
| Downloads | CSV and JSON of the filtered view. Zip of all tables for one competition-season |
| First data | Checked-in seed. Same schema as a later full ingest |
| Audience | Someone pulling a season into a spreadsheet or checking a result |

Voice: archival and specific. The home page states what is in the archive. It does not welcome the user to the app.

Nav labels: **Pitchbook**, **Soccer**, **Cricket**, **Formula 1**, **Tennis**. Internal id for Formula 1 is `f1`. User-facing copy says Formula 1, not F1, except the id and file names.

## 3. Coverage clock

"Current" and "latest completed" are defined as of **Friday 11 December 2026, Asia/Calcutta**. The implementation must not hardcode that date as a forever cutoff. It reads seasons from the catalog rules below and only shows seasons that the catalog allows and that the manifest actually contains.

Played matches only. An unplayed fixture is not a row. A postponed match appears after it is played. An in-progress season contains the matches already played.

### Soccer

Club leagues, UEFA Champions League, UEFA Europa League, UEFA Conference League, UEFA Nations League, and international friendlies use a split season key `YYYY-YY` (August–July). `YY` is the next calendar year, zero-padded to two digits (`2029-30`, never `2029-3`).

On 11 December 2026 the current soccer season is **`2026-27`**. It is in progress. The backfill target runs from **`2015-16` inclusive** through `2026-27`.

Tournament editions use the official edition year, not the August–July key:

| Competition | Edition keys inside the window | Notes |
| --- | --- | --- |
| FIFA World Cup | `2018`, `2022`, `2026` | Finals only. 2014 is before the window. |
| UEFA European Championship | `2016`, `2020`, `2024` | `2020` was played in 2021. The key stays `2020`. |
| Copa América | `2016`, `2019`, `2021`, `2024` | 2015 (June–July 2015) is before 1 August 2015 and is out. The postponed 2020 tournament was branded 2021, so the key is `2021`. There is no `2020` Copa América. |

Friendlies use the August–July key. The first included civil date is **1 August 2015**. A friendly on 31 July 2015 is out. Season from a friendly's civil date:

- Month is August–December: `season` is `{year}-{next year's last two digits}`.
- Month is January–July: `season` is `{previous year}-{this year's last two digits}`.

Priority when assigning `season`: tournament edition year for World Cup, Euros, and Copa América; otherwise the competition's official season. Never recompute a league match's season from its civil date. A May fixture played in August after a postponement keeps the official season. Friendlies have no official season, so they use the August rule.

Nations League is not an every-year competition. Season keys are only:

`2018-19`, `2020-21`, `2022-23`, `2024-25`, `2026-27`

Finals belong to that competition season even if they are played in the following calendar year (the 2020-21 finals were played in October 2021 and still use `2020-21`). As of this clock, `2026-27` is the current Nations League season. Do not invent a `2019-20` Nations League.

Conference League keys start at `2021-22`. There is no earlier season. Display name is **UEFA Europa Conference League** for `2021-22` through `2023-24`, and **UEFA Conference League** from `2024-25`. The id stays `uefa-conference-league`.

### Cricket

Men's internationals: civil start date on or after **1 August 2015**, through the latest start date present in the data. Season key is the **calendar year of `start_date`**. A Test that starts on 31 December and ends in January keeps the December year.

IPL: season key is the edition year, from **`2016`** through the latest **completed** edition. On this clock that latest completed edition is **2026** (the league is played in the northern spring). IPL 2015 is out. Do not add 2027 until that edition has finished.

World Test Championship browse keys are cycles, not calendar years: `2019-21`, `2021-23`, `2023-25`, `2025-27`. The match row's `season` is still the calendar year. See section 9.

The 2015 Cricket World Cup (February–March 2015) is before 1 August 2015 and is out.

### Formula 1

There is no 2015/16 season. The World Championship is a calendar-year series. Season key is `2015`, `2016`, and so on.

Target: **2015 through the latest championship whose final round has an official classification.** On 11 December 2026, treat **2026** as that season unless the last round's final classification is not published yet, in which case the latest completed season is 2025. This spec does not name a champion and does not include race results.

### Tennis

There is no 2015/16 tennis season in this product. A season is the calendar year of the slam. Season key is `2015`.

Target: the **2015 Australian Open** through the **latest completed slam**. On 11 December 2026 all four 2026 slams are complete (the US Open is in late summer). Australian Open 2027 is out. **Wimbledon 2020 was not played.** Roland Garros 2020 was played in September–October 2020 and still uses season `2020`.

## 4. Information architecture

### Routes

| Page | Path | What it shows |
| --- | --- | --- |
| Home | `/` | Four sport entries |
| Competition index | `/{sport}` | Competitions for that sport |
| Season results | `/{sport}/{competition_id}/{season}` | Results table for one competition-season |
| Competition latest | `/{sport}/{competition_id}` | Redirects to the latest season present in the manifest for that competition |
| Detail | `/{sport}/{competition_id}/{season}/{event_id}` | One match, one Grand Prix round, or one slam match |
| Dataset | `/{sport}/dataset` | Cross-competition filter, table, downloads |
| Filtered CSV | `/{sport}/dataset/download.csv` | Same filters as the dataset page, as a query string |
| Filtered JSON | `/{sport}/dataset/download.json` | Same |
| Full export | `/{sport}/{competition_id}/{season}/download.zip` | Every table for that competition-season |

`{sport}` is `soccer`, `cricket`, `f1`, or `tennis`.

Unknown sport, competition, or season: the 404 in section 5. A season that is outside the catalog is a 404. A season that is inside the catalog but absent from the manifest is a 404 on the first build (the switcher only lists seasons the manifest contains). Do not render a fake empty season the seed never claimed to include.

### Home

Four entries, in this order: Soccer, Cricket, Formula 1, Tennis. Each entry shows:

- The sport name
- One sentence of scope (copy in the sport sections)
- The coverage line from the catalog
- A single accent stripe in that sport's color

Each entry links to `/{sport}`. The home page does not list scores.

### Competition index

A list, not a card grid of marketing tiles. Columns: competition, kind, target window, seasons actually in the manifest. The last column is how a visitor can see that the seed is partial.

### Season switcher

Horizontal chips, scrollable on mobile. One chip per season present in the manifest for that competition, ascending. The selected chip uses the sport accent as a fill. The page caption states the mode, for example: "Sample seed. Target coverage is 2015-16 through the current season."

Default season: the latest key present for that competition, compared in catalog order (split years sort by the starting year; edition years sort numerically; WTC cycles sort by their start year).

### Results table

Desktop (`md` and up, Tailwind's 768px breakpoint): a data table. Mobile: one stacked card per row with the same facts as the default columns, in the same order. The card links to the detail page.

Default sort inside a season page:

- Soccer, cricket, tennis: `date` or `start_date` ascending, then `match_id` ascending.
- Formula 1 season page: `round` ascending. Within a round, session order is qualifying, sprint qualifying, sprint, race. Within a session, classification order ascending.

The dataset page sorts season descending, then the same within-season order.

Sort affordances on the first build: the default above, plus a date toggle on soccer, cricket, and tennis. Do not build a multi-column sort UI.

### Detail

The score, result, or classification is the primary fact. Dataset-only fields (signed goal difference, raw ids) sit in a secondary block labelled "Dataset fields", still visible without a click on desktop, behind a disclosure on mobile if the page is long. Do not hide the primary score.

### Filters

Filters live in the query string so a download matches the screen.

| Param | Applies | Behavior |
| --- | --- | --- |
| `season` | Dataset page | One season key. Omit means all seasons in the manifest. |
| `competition` | Dataset page | One `competition_id`. |
| `q` | All sport tables | Case-insensitive substring. Soccer and cricket: team display name. Formula 1: driver or constructor display name. Tennis: either player display name. Fewer than 2 characters means no text filter. |
| `result` | Soccer | `home_win`, `away_win`, or `draw`. |
| `decided_by` | Soccer | `regulation`, `extra_time`, `penalties`, `awarded`. |
| `method` | Cricket | A value from the method enum in section 9. |
| `session` | Formula 1 | `qualifying`, `sprint_qualifying`, `sprint`, `race`. |
| `draw` | Tennis | `mens_singles` or `womens_singles`. |
| `round` | Tennis | A round code from section 11. |

The season page already has competition and season from the path. It does not repeat them as dropdowns. It does show search and the sport-specific filters.

`q` is applied in the page and in the download route. It is not sent to a third party.

### Downloads

Two actions on the dataset page: **Download CSV** and **Download JSON**. They export the filtered **browse grain** (soccer matches, cricket matches, Formula 1 driver-session rows, tennis matches). Child tables are not silently flattened into that file.

A third action, **Download full season**, is enabled only when the path is a competition-season page, or when the dataset page has both `competition` and `season` set to one value. Otherwise the control is inactive and the helper reads: "Select one competition and one season for the full export."

The full export is a zip:

```
manifest.json
{table}.csv
{table}.json
```

One pair per physical table in that sport. JSON for a single table is an array of objects. The filtered JSON download is an array. The zip's JSON files are arrays too, plus `manifest.json` copied from the app manifest (section 12).

File names:

- Filtered: `pitchbook-{sport}-{competition_id}-{season}.csv` when both are filtered to one value, otherwise `pitchbook-{sport}-filtered.csv`. Same with `.json`.
- Zip: `pitchbook-{sport}-{competition_id}-{season}-full.zip`

CSV rules:

- UTF-8, no BOM, RFC 4180, comma separator, header row.
- Header names are the field names in this spec, in the order given for that table.
- Null is an empty cell. JSON null is `null`. Do not write `N/A`, `null`, or `-` into CSV.
- Booleans are `true` and `false`.
- Dates are `YYYY-MM-DD`.
- Numbers are unquoted in JSON. Integers have no decimal point. Percentages are numbers, and the UI adds `%`.

Child-table rows repeat context columns (`season`, competition or tournament id, date, match id) so each CSV is usable without a join.

Buttons are inactive when the filter matches zero rows.

These routes are GET. The first build has no state-changing request.

### Shareable state

Filter query params and the path are the entire view state. No local-storage memory of filters.

## 5. Interface states

Use these sentences. Do not paraphrase them in the build.

| State | Copy | Behavior |
| --- | --- | --- |
| Loading | No sentence. | Eight skeleton rows. Filter controls are visible and inactive. The page heading and season chips stay put so the layout does not jump. |
| Dataset failed to load | "This dataset did not load." | Button: "Try again". No empty table underneath. |
| 404 | "This page is not in the archive." | Link: "Back to Pitchbook". |
| Season has no rows | "No played matches are in the seed for this season." | Shown when the manifest lists the season and the table is empty before filters. |
| Filters match nothing | "Nothing matches these filters." | Button: "Clear filters". |
| Search matches nothing | "No names match "{query}"." | `{query}` is the user's text, escaped. Button: "Clear filters". |
| Download preparing | "Preparing file…" | Only if generation is still running after 300ms. The seed is local, so this should be rare. |
| Seed mode banner | "Sample seed. This is not the full history." | Visible on every sport index, season page, and dataset page while `manifest.mode` is `seed`. |
| Full mode banner | "Archive through the seasons listed in the manifest." | Used when `manifest.mode` is `full`. Still do not claim a season the manifest does not list. |

Null in the UI is an em dash (`—`, U+2014). Null is not `0`. A real zero, including an attendance of 0, is shown as `0`.

CSV empty cells and UI em dashes are different on purpose.

## 6. Visual system

Sporty, modern, black. One accent per page. The accent marks the active sport, the selected season chip, key numbers (score, finish position, set score), and links. It is not a rainbow, and it is not a gradient.

### Tokens

Map these onto shadcn CSS variables. The first build is dark only. Do not ship a light theme.

| Token | Role | Value |
| --- | --- | --- |
| Background | Page | `#07080A` |
| Surface | Table, season bar, detail panels | `#111318` |
| Surface raised | Popovers, mobile filter sheet | `#181B22` |
| Border | Hairline on surface | white at 8% opacity |
| Text | Primary copy | `#F4F4F5` |
| Text secondary | Metadata, helper text | `#A1A1AA` |
| Text muted | Empty-state secondary line | `#71717A` |
| Accent, soccer | Active sport, key numbers, links | `#3B82F6` (blue) |
| Accent, cricket | Same roles | `#F97316` (orange) |
| Accent, Formula 1 | Same roles | `#EF4444` (red) |
| Accent, tennis | Same roles | `#22C55E` (green) |

Set `--primary`, `--ring`, and link color from the page's sport. The home page has no single accent; each sport entry sets its own stripe and its own link color.

Suggested variable hook: `data-sport="soccer"|"cricket"|"f1"|"tennis"` on the page shell.

Accent button label:

- Soccer blue and Formula 1 red: white label.
- Cricket orange and tennis green: near-black label (`#07080A`).

If a pair fails WCAG AA for the button label (4.5:1), darken that accent one step in the same hue (Tailwind 600) rather than picking a new hue. Body copy stays off-white. Do not set paragraphs in the accent color.

### Type and density

- UI font: the shadcn default sans (Geist, as shipped by the scaffold). No display script and no condensed novelty face.
- Scores, grids, positions, and set scores: the same font, semibold, `tabular-nums`, tight tracking.
- The detail score is `text-4xl` on desktop and `text-3xl` below `md`.
- Tables are dense. Numeric columns are right-aligned. Names are left-aligned.
- Row hover is white at 4% opacity on the surface.
- Wordmark: "Pitchbook", semibold. Beside it, a muted tracking-wide label "RESULTS". No logo image in the first build.

### Accent budget

Allowed: nav active item, season chip selected, primary download button, score numerals, table links, the home-page stripe (one per sport).

Not allowed: coloring every badge, coloring both teams, gradients, full-bleed accent backgrounds, a different color per competition.

### Components

Use shadcn primitives for Button, Input, Select, Dropdown Menu, Table, Badge, Skeleton, Tabs, and Sheet (the mobile filter sheet). An empty state is a heading plus the sentence from section 5 plus one button. Do not add a second component library.

### Layout

- Content width: 1120px, centered, 16px page padding on mobile and 24px from `md` up.
- Desktop nav: top bar with the wordmark and the four sports.
- Mobile nav: wordmark, then the four sports as a horizontally scrolling row of text buttons. The active sport is accent-colored and semibold.
- Filters on mobile open in a sheet. Download actions stay on the page, not only inside the sheet.
- The table region scrolls horizontally if a future column set overflows. The first build's default columns must fit a 768px content area without horizontal scroll.

### Accessibility

- The selected season is a filled chip and a `aria-current` control, not color alone.
- Each results table has a caption naming the competition and season.
- The soccer score has an accessible name in the form "{home_team} {home_goals}, {away_team} {away_goals}, {result label}".
- Skeleton loading uses `aria-busy` on the table region.
- Focus rings use the sport accent.

## 7. Data strategy

### First build

Checked-in JSON under `data/seed/`, validated at build time against the schema in this document. Pages read the seed. There is no database and no runtime fetch of sports data.

If a later full file set exceeds 20 MB, generate a SQLite file offline from the same schema and query that. Do not change field names when that happens. The first seed must stay under 2 MB and be safe to import at build time.

A failing seed validation fails the build. Do not skip bad rows in production.

### Upstream, later and offline

The app does not call these during a page view. A later ingest job maps them into this schema. Confirm each license at ingest time and record the check in `DATA_SOURCES.md`. If redistribution is not allowed, keep the full files out of git and keep shipping the seed.

| Sport | Intended upstream | What the first build does instead |
| --- | --- | --- |
| Soccer | football-data.org for results and fixtures where the free coverage is enough. API-Football (api-sports) for possession, cards, fouls, tackles, interceptions, lineups, and managers when a key exists later. | Hand-checked seed. Advanced stats null where the seed has no source. |
| Cricket | Cricsheet YAML for men's internationals and the IPL. | Seed at match, innings, and card grain. The offline ingest may read deliveries in order to compute cards, dots, and the powerplay summary, then discard the balls. The app does not store or download a ball table. |
| Formula 1 | Jolpica-F1, the maintained Ergast successor. Resources: season results, qualifying, sprint, sprint qualifying. Confirm the base URL at ingest time. | Seed of driver-session rows. No OpenF1, no telemetry. |
| Tennis | Jeff Sackmann's `tennis_atp` and `tennis_wta` repositories, slam main-draw files. | Seed of matches and sets. Map their columns into this schema. Do not copy those repositories into this spec. |

Licensing stance: do not vendor a large feed in the repo. Attribute the upstream on the dataset page in one line per sport. The seed itself is a small transcription for the interface, not a mirror of any feed.

Cricsheet has historically been published under a non-commercial Creative Commons license. Treat that as a warning to verify, not as legal advice. A public commercial deploy of a bulk Cricsheet copy is out of scope until the license check says otherwise.

### Honesty rule

`data/manifest.json` is required:

```json
{
  "mode": "seed",
  "spec_clock": "2026-12-11",
  "spec_timezone": "Asia/Calcutta",
  "generated_at": "2026-12-11T00:00:00Z",
  "sports": {
    "soccer": {
      "competitions": {
        "premier-league": ["2015-16"]
      }
    }
  }
}
```

`mode` is `seed` or `full`. The banner in section 5 reads `mode`. `competitions` lists only seasons that have at least one row. The UI must not imply that a missing season was played without matches.

### Identifiers

Ids are strings, unique inside their table, stable across exports.

| Entity | Pattern |
| --- | --- |
| Soccer match | `soc_{competition_id}_{season}_{YYYYMMDD}_{home_team_id}_{away_team_id}` |
| Cricket match | `cri_{match_class}_{YYYYMMDD}_{team_1_id}_{team_2_id}` |
| Formula 1 result | `f1_{season}_{round}_{session}_{driver_id}` |
| Tennis match | `ten_{tournament_id}_{season}_{draw}_{round}_{player_1_id}_{player_2_id}` |

If a soccer id collides (two matches, same teams, same day), append `_2`. Do not use a random id in the seed; collisions must be readable.

Team, driver, constructor, and player ids are slugs or the upstream id, lowercase, and **not shared across sports**. India the cricket team and India the soccer team are different records. No cross-sport entity resolver.

Display names are the common English names. `venue` and people fields are UTF-8.

### Dates

`date` and `start_date` are the civil date at the venue, not a UTC date that might roll a late kickoff into the next day. Optional `kickoff_utc` / `start_time_utc` is an ISO-8601 instant. Season keys use the civil date plus the rules in section 3.

### Denormalization

Fact rows repeat the names a spreadsheet user needs (`competition`, `season`, team or player names). Ids are also present. Do not make the CSV depend on a lookup file.

## 8. Soccer

Scope sentence for the home page: "Club leagues and international tournaments from the 2015/16 season, with the score and the team stats recorded for each match."

### Competitions

| `competition_id` | Display name | Kind | First key | Season rule |
| --- | --- | --- | --- | --- |
| `uefa-nations-league` | UEFA Nations League | International | `2018-19` | Split year, cycle list in section 3 |
| `fifa-world-cup` | FIFA World Cup | International finals | `2018` | Edition year |
| `copa-america` | Copa América | International finals | `2016` | Edition year |
| `uefa-european-championship` | UEFA European Championship | International finals | `2016` | Edition year |
| `international-friendlies` | International friendlies | International | `2015-16` | August–July |
| `uefa-champions-league` | UEFA Champions League | Club | `2015-16` | Split year |
| `uefa-europa-league` | UEFA Europa League | Club | `2015-16` | Split year |
| `uefa-conference-league` | UEFA Conference League | Club | `2021-22` | Split year. Historical display name in section 3 |
| `premier-league` | Premier League | Club league | `2015-16` | Split year |
| `la-liga` | La Liga | Club league | `2015-16` | Split year. Spain, first division |
| `bundesliga` | Bundesliga | Club league | `2015-16` | Split year. Germany, 1. Bundesliga |
| `serie-a` | Serie A | Club league | `2015-16` | Split year. Italy |
| `ligue-1` | Ligue 1 | Club league | `2015-16` | Split year. France |

Included matches for the three European club competitions: group stage or league phase, knockout play-offs (2024-25 onward), round of 16, quarter-finals, semi-finals, and final.

Excluded for those three: summer qualifying (first, second, and third qualifying rounds, and the play-off that only decides group-stage entry).

From `2024-25`, Champions League, Europa League, and Conference League use a league phase. `group` is null on those matches and `round_code` is `league_phase`. Through `2023-24`, group-stage matches have `group` set to the group letter. Do not require a group letter to validate a 2024-25 match.

World Cup, Euros, and Copa América rows are the final tournaments only. Qualifying and intercontinental play-offs are out of scope.

Friendlies are senior men's national-team "A" friendlies. Club friendlies, youth internationals, and women's internationals are out of scope.

`round_code` values:

`matchday`, `group`, `league_phase`, `knockout_playoff`, `round_of_32`, `round_of_16`, `quarter_final`, `semi_final`, `third_place`, `final`, `nations_league_finals`, `friendly`.

`round` is the display label ("Matchday 12", "Quarter-final", "League phase"). `matchday_number` is an integer when `round_code` is `matchday`, otherwise null.

`nations_league_league` is `A`, `B`, `C`, or `D` on Nations League matches, otherwise null.

### Grain

One row per match in `soccer_matches`. That is the browse grain and the only soccer table.

### Score, result, and goal difference

- `home_goals` and `away_goals` are the score at the end of play: full time, or after extra time if extra time was played. They **do not** include penalty-shootout kicks.
- `home_goals_regulation` and `away_goals_regulation` are the score at the end of 90 minutes plus stoppage time. When `decided_by` is `regulation` or `awarded`, they equal `home_goals` and `away_goals`.
- `home_shootout` and `away_shootout` are penalty-shootout goals. They are null unless `decided_by` is `penalties`. They are not in-match penalty-kick goals. In-match penalties are already inside the goal totals.
- `result` is who progressed or who won, including extra time and shootouts: `home_win`, `away_win`, or `draw`.
- `decided_by` is `regulation`, `extra_time`, `penalties`, or `awarded`.
- A draw that is the end of the match (groups, leagues, friendlies) has `result` `draw` and `decided_by` `regulation`.
- A shootout has a winner in `result`, `decided_by` `penalties`, and usually `home_goals == away_goals`, so both goal-difference fields are 0. That is correct. The shootout is not a goal difference.
- `goal_difference` is `abs(home_goals - away_goals)`, an integer greater than or equal to 0.
- `signed_goal_difference` is `home_goals - away_goals`. It is negative when the away team scored more.

Why both: the absolute value is "how many goals separated the sides" and matches the requested field. It cannot be summed into a home-advantage total, because the sign is gone. The signed field can. Neither field includes shootout kicks.

Display labels for `result`: "Home win", "Away win", "Draw".

`status` is `played`, `awarded`, or `abandoned`.

- Default table and default downloads include `played` and `awarded`.
- `abandoned` with no official result has null goals and null `result`, and is excluded from the default table. It may exist in the file. The first seed does not need an abandoned row.
- An awarded score (a walkover recorded as 3-0 by the competition) is stored in the goal fields, team stats are null, and `decided_by` is `awarded`.
- If an abandoned match is replayed, store the replay only.

### Team stats

Countable team stats are stored as home and away integers **and** as a match total under the original name.

| Total (requested name) | Split |
| --- | --- |
| `yellow_cards` | `yellow_cards_home`, `yellow_cards_away` |
| `red_cards` | `red_cards_home`, `red_cards_away` |
| `fouls` | `fouls_home`, `fouls_away` |
| `offsides` | `offsides_home`, `offsides_away` |
| `tackles` | `tackles_home`, `tackles_away` |
| `interceptions` | `interceptions_home`, `interceptions_away` |

When both splits are non-null, the total **must** equal the sum. When the source only has a match total, store the total and leave the splits null. Do not divide a total across the two teams.

Card counting: a second yellow is one `yellow_cards` event for each of the two cautions, and one `red_cards` event for the dismissal. A straight red is a red only.

Possession is a share, not a count. A home-plus-away total is not a statistic.

- `possession_home` and `possession_away` are numbers from 0 to 100 (one decimal allowed): that team's share of possession.
- `possession` equals `possession_home`. The requested column name is kept. It means the home side's possession percent.
- Store both sides. Do not assume they sum to exactly 100; rounding in the source is allowed. If one side is null, the other may still be present.

All of these stat fields are null when the source does not have them. Friendlies and older internationals will often be null. Do not fill them with zeros.

### Sheet fields

- `home_manager` and `away_manager`: display name of the person in charge for that match, caretaker included, with no job title in the string. Null if unknown.
- `home_formation` and `away_formation`: starting formation only. Outfield counts joined by hyphens, summing to 10, such as `4-3-3` or `4-2-3-1`. The goalkeeper is implied. If a source writes `1-4-3-3` and the last three numbers sum to 10, drop the leading `1`. In-game changes are not stored.
- `motm`: one player display name. Null if the source has none. If a source names two, store the first only.

### Fields, in CSV order

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `match_id` | string | no | Stable id |
| `date` | date | no | Venue civil date |
| `competition_id` | string | no | Catalog id |
| `competition` | string | no | Display name, historical when it changed |
| `season` | string | no | Season key |
| `home_team_id` | string | no | Slug |
| `home_team` | string | no | Display name |
| `away_team_id` | string | no | Slug |
| `away_team` | string | no | Display name |
| `result` | enum | yes | `home_win`, `away_win`, `draw`. Null only when `status` is `abandoned` and no result was awarded |
| `decided_by` | enum | yes | `regulation`, `extra_time`, `penalties`, `awarded` |
| `home_goals` | integer | yes | End of play, excluding shootout. Required when `status` is `played` or `awarded` |
| `away_goals` | integer | yes | Same |
| `home_goals_regulation` | integer | yes | End of regulation. Required when goals are present |
| `away_goals_regulation` | integer | yes | Same |
| `home_shootout` | integer | yes | Shootout goals. Required when `decided_by` is `penalties`, otherwise null |
| `away_shootout` | integer | yes | Same |
| `goal_difference` | integer | yes | Absolute difference of `home_goals` and `away_goals` |
| `signed_goal_difference` | integer | yes | `home_goals - away_goals` |
| `possession` | number | yes | Equal to `possession_home` |
| `possession_home` | number | yes | Home possession percent, 0–100 |
| `possession_away` | number | yes | Away possession percent, 0–100 |
| `yellow_cards` | integer | yes | Match total |
| `yellow_cards_home` | integer | yes | |
| `yellow_cards_away` | integer | yes | |
| `red_cards` | integer | yes | Match total, including second-yellow dismissals |
| `red_cards_home` | integer | yes | |
| `red_cards_away` | integer | yes | |
| `fouls` | integer | yes | Match total |
| `fouls_home` | integer | yes | |
| `fouls_away` | integer | yes | |
| `offsides` | integer | yes | Match total |
| `offsides_home` | integer | yes | |
| `offsides_away` | integer | yes | |
| `tackles` | integer | yes | Match total |
| `tackles_home` | integer | yes | |
| `tackles_away` | integer | yes | |
| `interceptions` | integer | yes | Match total |
| `interceptions_home` | integer | yes | |
| `interceptions_away` | integer | yes | |
| `motm` | string | yes | Player of the match |
| `home_manager` | string | yes | |
| `away_manager` | string | yes | |
| `home_formation` | string | yes | Starting formation |
| `away_formation` | string | yes | Starting formation |
| `venue` | string | yes | Display string, "{venue_name}, {venue_city}" when both exist |
| `venue_name` | string | yes | |
| `venue_city` | string | yes | |
| `venue_country` | string | yes | |
| `neutral_venue` | boolean | no | |
| `attendance` | integer | yes | Official figure. `0` means nobody was admitted, not "unknown" |
| `status` | enum | no | `played`, `awarded`, `abandoned` |
| `round_code` | enum | no | List above |
| `round` | string | no | Display label |
| `matchday_number` | integer | yes | |
| `group` | string | yes | Group letter, or null |
| `nations_league_league` | enum | yes | `A` `B` `C` `D` or null |
| `kickoff_utc` | string | yes | ISO-8601 instant |
| `source_match_id` | string | yes | Upstream id when the ingest has one |

### Validation

- When both goal pairs exist and `decided_by` is `regulation` or `awarded`, regulation goals equal final goals.
- When `decided_by` is `extra_time`, regulation goals are level, the final score is not level, and `result` is the winner of the final score. A level score after extra time that produces a winner is `penalties`, not `extra_time`.
- If `decided_by` is `penalties`, `result` is not `draw`, both shootout fields are non-null integers greater than or equal to 0, and the two shootout totals are not equal.
- `goal_difference` and `signed_goal_difference` match the formulas.
- Formation, when present, matches `^[1-9](-[1-9])+$` and the parts sum to 10.
- Possession fields, when present, are between 0 and 100 inclusive.
- Splits and totals agree under the sum rule above.
- `yellow_cards_*` and `red_cards_*` are greater than or equal to 0. There is no upper bound that should fail a build (a match can be wild), but a value over 30 on a single side should fail validation as a transcription error.

### Default table columns

Date, Home, Score, Away, Result. Score is `{home_goals}–{away_goals}` using an en dash. When `decided_by` is `extra_time`, append " AET". When it is `penalties`, append " ({home_shootout}–{away_shootout} pens)".

The dataset page adds Goal difference and Possession (the home percent). Cards and the other counting stats are on the detail page and in the file, not in the default table.

### Detail page

- Heading: `{home_team}` score `{away_team}`, then the result label and `decided_by` in words ("After extra time", "After penalties", "Awarded", or nothing extra for regulation).
- Subheading: competition, season, round, date, venue.
- When regulation differs from the final score, show a line "After 90 minutes: {home_goals_regulation}–{away_goals_regulation}".
- Managers and formations under each team name.
- Possession as a two-part bar labelled with both percents, only when at least one of the two fields is non-null. Do not draw a 50–50 bar for null.
- Counting stats as three columns: home value, label, away value. Use the split fields. If a split is null and the total is present, show the total once in a single line ("Yellow cards: 4") instead of a fake split.
- Player of the match, or the em dash.
- Dataset fields: `goal_difference`, `signed_goal_difference`, `match_id`.

### Full-backfill size checks

Use these only when `manifest.mode` is `full`. Do not fail a seed for being smaller.

| Competition | Check |
| --- | --- |
| Premier League, La Liga, Serie A | 380 matches in a completed season |
| Bundesliga | 306 matches in a completed season |
| Ligue 1 | 380 through `2022-23` (20 clubs). 306 from `2023-24` (18 clubs) |
| World Cup 2018 and 2022 | 64 matches each |
| Euros 2016, 2020, 2024 | 51 matches each |
| World Cup 2026, Copa América editions | Do not hardcode a count. Check the official fixture list at ingest |

An in-progress season is not subject to the completed-season count.

### Shape example

Not a real match. Do not present it as one.

```json
{
  "match_id": "soc_premier-league_2015-16_20150808_home-fc_away-fc",
  "date": "2015-08-08",
  "competition_id": "premier-league",
  "competition": "Premier League",
  "season": "2015-16",
  "home_team_id": "home-fc",
  "home_team": "Home FC",
  "away_team_id": "away-fc",
  "away_team": "Away FC",
  "result": "home_win",
  "decided_by": "regulation",
  "home_goals": 2,
  "away_goals": 1,
  "home_goals_regulation": 2,
  "away_goals_regulation": 1,
  "home_shootout": null,
  "away_shootout": null,
  "goal_difference": 1,
  "signed_goal_difference": 1,
  "possession": 58.0,
  "possession_home": 58.0,
  "possession_away": 42.0,
  "yellow_cards": 3,
  "yellow_cards_home": 2,
  "yellow_cards_away": 1,
  "status": "played",
  "round_code": "matchday",
  "round": "Matchday 1",
  "neutral_venue": false
}
```

## 9. Cricket

Scope sentence: "Men's Tests, one-day internationals, and T20 internationals from August 2015, the ICC events in that window, and the IPL from 2016."

Out of scope for v1: women's internationals, the Women's Premier League, The Hundred, the Big Bash League, the Pakistan Super League, and other franchise leagues. Ball-by-ball is not a table in v1.

### Competitions and views

Store each match **once**. Formats and tournaments are two ways to browse the same row.

| `competition_id` | What the page lists |
| --- | --- |
| `test` | Every men's Test in the window |
| `odi` | Every men's ODI in the window, including World Cup and Champions Trophy matches |
| `t20i` | Every men's T20I in the window, including T20 World Cup matches |
| `icc-cricket-world-cup` | Matches with `tournament_id` `icc-cricket-world-cup` |
| `icc-champions-trophy` | Matches with that `tournament_id` |
| `icc-t20-world-cup` | Matches with that `tournament_id` |
| `world-test-championship` | Matches whose `wtc_cycle` equals the selected cycle, including the final |
| `indian-premier-league` | IPL matches |

A download of "all cricket" dedupes on `match_id`. Tournament pages are filters, not copies.

`match_class` is `test`, `odi`, `t20i`, or `ipl`.

`format` is `test`, `odi`, or `t20`. Both `t20i` and `ipl` have format `t20`.

`tournament_id` is null for bilateral series and for the IPL. It is one of `icc-cricket-world-cup`, `icc-champions-trophy`, `icc-t20-world-cup`. The World Test Championship is represented by `wtc_cycle`, not by duplicating `tournament_id` on every bilateral Test. The WTC final has `wtc_cycle` set and `match_class` `test`.

`series_name` is a nullable string ("England in India"). A series that crosses 1 January can appear in two calendar-year seasons. v1 does not add a series page. The name is a column.

Edition notes, keys are the match's calendar `season` unless stated:

- Cricket World Cup: 2019 and 2023 are in the window. 2015 is out. A later edition is in only if it has been played.
- Champions Trophy: 2017 and 2025. There is no 2021 edition (it was not played).
- Men's T20 World Cup: 2016, 2021, 2022, 2024, 2026 if that edition has been played by ingest time. There is no 2020 edition. The 2021 event was postponed from 2020 and the key year is 2021.
- WTC cycles: `2019-21`, `2021-23`, `2023-25`, `2025-27`. Tests before the championship have `wtc_cycle` null. The WTC season switcher lists cycles, not calendar years. Other cricket competitions list calendar years.

### Grain

Four tables. The browse table is matches. Batting and bowling are separate tables because the columns do not share a grain. (A "three table" mental model of match / innings / players is the same archive; the physical contract is four tables.)

| Table | Grain |
| --- | --- |
| `cricket_matches` | One row per match |
| `cricket_innings` | One row per innings, including each super over |
| `cricket_batting` | One row per player per innings |
| `cricket_bowling` | One row per bowler per innings |

### Result model

`method` (closed enum):

| Value | When |
| --- | --- |
| `normal` | A win on the first innings scores, including a Test win and an innings win |
| `dls` | Duckworth-Lewis-Stern decided the target or the result |
| `super_over` | The match was decided in a super over |
| `tie` | Scores finished level and the match is an official tie (not a super-over win, and not a Test draw) |
| `draw` | A Test drawn by time or agreement |
| `no_result` | Abandoned without a result |

`winner_team_id` is null for `tie`, `draw`, and `no_result`.

Margin:

- `margin_runs` integer, nullable
- `margin_wickets` integer, nullable
- `margin_kind`: `runs`, `wickets`, `innings_and_runs`, or null

An innings victory sets `margin_kind` to `innings_and_runs` and `margin_runs` to the run margin. A super-over win has null margin fields; the super-over innings carry the scores. A DLS win uses the official revised margin and the chase innings carries `target`.

`result_text` is generated from these fields, not typed by hand, so the prose cannot contradict the columns. Patterns:

- "{team} won by {n} runs"
- "{team} won by {n} wickets"
- "{team} won by an innings and {n} runs"
- "{team} won by super over"
- the same win sentences with " (DLS)" when `method` is `dls`
- "Match drawn"
- "Match tied"
- "No result"

Toss: `toss_winner_id`, `toss_decision` `bat` or `field`. Both null if the toss did not happen.

`motm` is the primary player of the match, display name. `motm_joint` is a second name when the award was shared, otherwise null.

### Match fields, in CSV order

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `match_id` | string | no | |
| `match_class` | enum | no | `test`, `odi`, `t20i`, `ipl` |
| `format` | enum | no | `test`, `odi`, `t20` |
| `competition_id` | string | no | The format competition, or `indian-premier-league` |
| `tournament_id` | string | yes | ICC event id, else null |
| `wtc_cycle` | string | yes | `2019-21` form, else null |
| `season` | string | no | Calendar year of `start_date`, or the IPL edition year |
| `series_name` | string | yes | |
| `start_date` | date | no | Venue civil start date |
| `end_date` | date | no | Last day played, not the scheduled unused day |
| `team_1_id` | string | no | First named side. Not "the winner". Not "batted first" |
| `team_1` | string | no | Display name |
| `team_2_id` | string | no | |
| `team_2` | string | no | |
| `home_team_id` | string | yes | Null at a neutral venue |
| `neutral_venue` | boolean | no | |
| `toss_winner_id` | string | yes | |
| `toss_decision` | enum | yes | `bat`, `field` |
| `winner_team_id` | string | yes | |
| `method` | enum | no | Closed list above |
| `margin_kind` | enum | yes | `runs`, `wickets`, `innings_and_runs` |
| `margin_runs` | integer | yes | |
| `margin_wickets` | integer | yes | |
| `result_text` | string | no | Generated |
| `motm` | string | yes | |
| `motm_joint` | string | yes | |
| `venue` | string | yes | Display "{venue_name}, {venue_city}" |
| `venue_name` | string | yes | |
| `venue_city` | string | yes | |
| `venue_country` | string | yes | |
| `source_match_id` | string | yes | Cricsheet id when ingesting from Cricsheet |

`team_1` is a stable listing order from the source (Cricsheet team order when that is the source). Do not reorder it to put the winner first.

### Innings fields, in CSV order

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `innings_id` | string | no | `{match_id}_inn_{innings_number}` |
| `match_id` | string | no | |
| `season` | string | no | Copied from the match |
| `competition_id` | string | no | |
| `start_date` | date | no | |
| `innings_number` | integer | no | 1–4 for the match, then 5+ if more than one super over needs a slot. Super overs use `innings_kind` |
| `innings_kind` | enum | no | `main` or `super_over` |
| `batting_team_id` | string | no | |
| `batting_team` | string | no | |
| `bowling_team_id` | string | no | |
| `bowling_team` | string | no | |
| `runs` | integer | no | Bat plus extras |
| `wickets` | integer | no | |
| `overs` | string | no | Cricket notation. `12.3` means 12 overs and 3 balls, not a decimal |
| `legal_balls` | integer | no | |
| `run_rate` | number | yes | Runs per over, two decimals. Null if `legal_balls` is 0 |
| `closure` | enum | no | `all_out`, `declared`, `target_reached`, `overs_bowled`, `forfeited`, `interrupted` |
| `followed_on` | boolean | no | True on the innings that followed on |
| `target` | integer | yes | Revised or original target when this innings is a chase |
| `extras_total` | integer | yes | |
| `extras_bye` | integer | yes | |
| `extras_leg_bye` | integer | yes | |
| `extras_wide` | integer | yes | Extra runs, not the count of wide deliveries |
| `extras_no_ball` | integer | yes | Extra runs |
| `extras_penalty` | integer | yes | |
| `powerplay_overs` | number | yes | Length of the first powerplay in overs. Limited-overs main innings only |
| `powerplay_runs` | integer | yes | |
| `powerplay_wickets` | integer | yes | |

`overs` validation: the ball digit is 0–5. `4.6` is invalid. `legal_balls` must equal complete overs times 6 plus the ball digit.

When all extras components are non-null, `extras_total` equals their sum.

Run rate is `runs / (legal_balls / 6)`, rounded to two decimals for storage.

Powerplay: one summary, the opening fielding restriction, not the later ones.

- T20 and IPL: the first 6 overs, throughout this window.
- ODI: the opening powerplay that applied to that match. Modern rules use 10 overs. Older matches in the window used a different split. Store the over length that actually applied in `powerplay_overs`. If the source does not say, leave the three powerplay fields null. Do not guess 10.
- Tests and super overs: powerplay fields null.
- Super-over runs are not folded into the main innings.

`follow_on` is not a separate match field. `followed_on` on the innings is the record. At most one innings per match has it true, and only in a Test.

### Batting fields, in CSV order

Include everyone who batted, plus members of the batting XI who did not bat (`dismissal` `did_not_bat`, counting stats null). IPL impact players and concussion substitutes are included when they appear on the card. Do not cap a card at 11.

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `batting_id` | string | no | `{innings_id}_{player_id}` |
| `match_id` | string | no | |
| `innings_id` | string | no | |
| `season` | string | no | |
| `competition_id` | string | no | |
| `start_date` | date | no | |
| `batting_team_id` | string | no | |
| `batting_team` | string | no | |
| `player_id` | string | no | |
| `player_name` | string | no | Name as printed on the card |
| `batting_position` | integer | yes | 1-based. Null for `did_not_bat` if the source has no order |
| `runs` | integer | yes | |
| `balls` | integer | yes | |
| `fours` | integer | yes | |
| `sixes` | integer | yes | |
| `strike_rate` | number | yes | `runs / balls * 100`, two decimals, null when `balls` is 0 or null |
| `dismissal` | enum | no | See list |
| `bowler_id` | string | yes | Bowler credited with the dismissal |
| `bowler_name` | string | yes | |
| `fielder_id` | string | yes | Catcher, stump, or primary run-out fielder |
| `fielder_name` | string | yes | |
| `is_captain` | boolean | no | |
| `is_keeper` | boolean | no | |
| `is_impact_player` | boolean | no | IPL impact player. False in internationals |
| `is_substitute` | boolean | no | Concussion substitute or similar |

`dismissal` values: `bowled`, `caught`, `caught_and_bowled`, `lbw`, `run_out`, `stumped`, `hit_wicket`, `obstructing_the_field`, `handled_the_ball`, `timed_out`, `retired_hurt`, `retired_out`, `retired_not_out`, `not_out`, `did_not_bat`.

### Bowling fields, in CSV order

One row per bowler who bowled at least one ball in that innings, including a super over.

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `bowling_id` | string | no | `{innings_id}_{player_id}` |
| `match_id` | string | no | |
| `innings_id` | string | no | |
| `season` | string | no | |
| `competition_id` | string | no | |
| `start_date` | date | no | |
| `bowling_team_id` | string | no | |
| `bowling_team` | string | no | |
| `player_id` | string | no | |
| `player_name` | string | no | |
| `overs` | string | no | Cricket notation |
| `legal_balls` | integer | no | |
| `maidens` | integer | yes | Completed maidens. Null if the source does not record them |
| `runs` | integer | no | Runs conceded |
| `wickets` | integer | no | |
| `economy` | number | yes | `runs / (legal_balls / 6)`, two decimals. Null if no legal ball |
| `dots` | integer | yes | Dot balls. Often missing; null, not zero, when unknown |
| `wides` | integer | yes | Count of wide deliveries when known |
| `no_balls` | integer | yes | Count of no-ball deliveries when known |

### Default table columns

Start date, Teams (`team_1` vs `team_2`), Result (`result_text`), Format, Venue.

### Detail page

- Teams, venue, dates, toss sentence ("{team} won the toss and chose to {bat or field}").
- `result_text` and method. Player of the match.
- One block per innings: scoreline `{runs}/{wickets} ({overs})`, run rate, extras breakdown, powerplay line when the three fields are non-null ("Powerplay ({powerplay_overs}): {runs}/{wickets}").
- Batting card and bowling card. `did_not_bat` listed under the card, not as a zero innings.
- Super overs after the main innings, labelled "Super over".

### Shape example

Not a real match.

```json
{
  "match_id": "cri_t20i_20160301_side-a_side-b",
  "match_class": "t20i",
  "format": "t20",
  "competition_id": "t20i",
  "season": "2016",
  "start_date": "2016-03-01",
  "end_date": "2016-03-01",
  "team_1": "Side A",
  "team_2": "Side B",
  "method": "normal",
  "margin_kind": "wickets",
  "margin_wickets": 6,
  "result_text": "Side B won by 6 wickets",
  "neutral_venue": false
}
```

## 10. Formula 1

Scope sentence: "The Formula 1 World Championship from 2015: qualifying, sprints, and the race classification."

One competition: `competition_id` `world-championship`, display name **FIA Formula 1 World Championship**.

Out of scope: Formula 2, Formula 3, Formula 1 Academy, other series, practice sessions, and telemetry.

There is no split season. Key `2015` is the 2015 championship. See section 3 for the end of the window.

### Grain

Browse grain and required table: `f1_session_results`, **one row per driver per session**.

Sessions in v1: `qualifying`, `sprint_qualifying`, `sprint`, `race`.

Practice is omitted. Do not create empty practice rows.

Optional table `f1_stints`, not required for the first build and not required in the seed: one row per tyre stint per driver per race or sprint. If the seed has no stints, the table is absent from the zip and the detail page hides the stint block.

Standings are **derived views**, not ingested tables. See below.

### What changed in sprint weekends

The schema always has the same columns. Sprint columns are null on weekends that had no sprint. `sprint_qualifying` rows exist only from 2023.

| Years | How the weekend works | Points for the sprint |
| --- | --- | --- |
| 2015–2020 | No sprint. Qualifying sets the race grid. | — |
| 2021 | Three sprint weekends (Great Britain, Italy, São Paulo). Friday qualifying set the sprint grid. The sprint result set the Grand Prix grid. | 3, 2, 1 for the top three |
| 2022 | Sprint result still set the Grand Prix grid. Friday qualifying set the sprint grid. | 8, 7, 6, 5, 4, 3, 2, 1 |
| 2023 onward | Sprint Shootout, later called Sprint Qualifying, sets the sprint grid. The main qualifying session sets the Grand Prix grid. The sprint does **not** set the race grid. | 8, 7, 6, 5, 4, 3, 2, 1 |

Store sprint-qualifying segment times in `q1_time`, `q2_time`, and `q3_time` on `session` `sprint_qualifying`. The UI labels them SQ1, SQ2, and SQ3 when the session is sprint qualifying, and Q1, Q2, and Q3 otherwise.

`sets_race_grid` is true when this session's finishing order was the Grand Prix grid: main qualifying on non-sprint weekends, main qualifying from 2023 onward, and the sprint in 2021 and 2022. It is false for sprints from 2023 onward and for sprint qualifying.

### Race points

Store the **official points** on the row, including half points (the 2021 Belgian Grand Prix awarded half points; other shortened races can too). `points` is a number that may have one decimal (`12.5`).

Do not recompute points from position in v1. Penalties, disqualifications, and shortened-race rules make a position table wrong often enough. Season standings are the sum of `points` across that season's sprint and race rows, after the final classification.

Race points structure, for validation only, not as a calculator:

- Race, 2015 onward: 25, 18, 15, 12, 10, 8, 6, 4, 2, 1 for the top ten.
- Fastest lap: an extra point from 2019 when the driver is classified in the top ten. The point is already inside `points` when it was awarded. `fastest_lap` is a boolean, not a second points column.
- Sprint points: the table above.

A later steward decision that is part of the official final classification is already reflected in the row. The stored result is the final classification, not the chequered-flag order. A months-later appeal can leave the archive stale; `manifest.generated_at` is the freshness label. No revision-history table in v1.

### Session result fields, in CSV order

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `result_id` | string | no | `f1_{season}_{round}_{session}_{driver_id}` |
| `season` | string | no | `2015` |
| `round` | integer | no | Championship round, 1-based |
| `grand_prix` | string | no | Official name, "British Grand Prix" |
| `circuit` | string | no | Circuit name |
| `country` | string | no | |
| `session_date` | date | no | Civil date of that session |
| `session` | enum | no | `qualifying`, `sprint_qualifying`, `sprint`, `race` |
| `sets_race_grid` | boolean | no | |
| `driver_id` | string | no | Jolpica/Ergast `driverId` when known (`max_verstappen`). Otherwise a slug |
| `driver_name` | string | no | |
| `driver_code` | string | yes | Three-letter code |
| `constructor_id` | string | no | Jolpica `constructorId` (`red_bull`, `racing_point`, `aston_martin`). Do not merge entrants the upstream keeps distinct |
| `constructor_name` | string | no | Name used that season |
| `grid` | integer | yes | Starting position after penalties. Null for qualifying rows and for a pit-lane start |
| `started_from` | enum | yes | `grid` or `pit_lane` on sprint and race rows. Null on qualifying rows |
| `qualifying_position` | integer | yes | Set on qualifying and sprint-qualifying rows |
| `q1_time` | string | yes | `1:18.234`. Null if the driver did not set a time in that segment |
| `q2_time` | string | yes | |
| `q3_time` | string | yes | |
| `q1_time_ms` | integer | yes | Milliseconds, for sorting |
| `q2_time_ms` | integer | yes | |
| `q3_time_ms` | integer | yes | |
| `finish_position` | integer | yes | Official classified or session position. Null if unclassified |
| `classified` | boolean | no | Completed the classification rules for that session. For a race, the 90% distance rule |
| `outcome` | enum | no | `finished`, `lapped`, `retired`, `disqualified`, `withdrew`, `not_classified`, `did_not_start` |
| `status` | string | no | Official status text ("Finished", "+1 Lap", "Engine", "Disqualified") |
| `laps` | integer | yes | Laps completed. Null if not applicable |
| `time_or_gap` | string | yes | Winner's total time, or a gap (`+5.234`, `+1 Lap`) |
| `time_ms` | integer | yes | Winner's total time, or the same-lap gap, in milliseconds. Null when the gap is in laps or the car did not finish |
| `points` | number | no | Official points for this session. `0` when none. Not null |
| `fastest_lap` | boolean | no | True for at most one driver in a race. False outside races, and false when there was no official fastest lap |
| `fastest_lap_time` | string | yes | Set on the race row of the driver who set it, and any driver row that records one. Null if unknown |
| `laps_led` | integer | yes | Laps led across the line. Null if unknown. Not required in the seed |
| `positions_gained` | integer | yes | `grid - finish_position` when both are non-null, the start was from the grid, and the driver was classified. Positive means places gained. Null for DNF, pit lane, and qualifying |
| `pit_stop_count` | integer | yes | Tyre-stop visits. Drive-through and stop-go without a tyre change are not counted. Null if unknown. `0` is a real count |

`positions_gained` is null rather than a large number when the driver does not have both a grid slot and a classified finish.

A driver who did not take part in a session has **no row** for that session. A mid-weekend replacement produces rows only for the sessions each driver entered.

### Stints (optional)

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `stint_id` | string | no | |
| `result_id` | string | no | The race or sprint row |
| `stint_number` | integer | no | 1-based |
| `compound` | enum | no | `soft`, `medium`, `hard`, `intermediate`, `wet`, `prime`, `option`, `unknown` |
| `lap_start` | integer | no | |
| `lap_end` | integer | no | |
| `stint_laps` | integer | no | |

2015 uses `prime` and `option` (the naming that year), not a three-compound palette. From 2016 the weekend-relative labels `soft`, `medium`, and `hard` are the values, even when the underlying Pirelli compound code differs by event. Do not require the C1–C5 code in v1. Intermediates and wets use those names in every season.

### Standings view

Compute in the app. Do not store a second source of truth.

Driver standing, per season:

- Sum of `points` on `sprint` and `race` rows.
- Position is rank by points descending, then by wins (race rows with `finish_position` 1), then by the best finish. This is a display rank for the archive. If it ever disagrees with an official tie-break, prefer a stored `official_position` override file later. v1 uses this rank and does not claim it is the FIA's tie-break in every historical case. Label the page "Points standings".
- A driver who changed constructor mid-season is one driver row. Show the constructors as a list. Constructor standings still give each entrant only its own points.

Constructor standing, per season: sum of `points` by `constructor_id`.

Wins, poles, and fastest laps on the standings page are counts from the session rows (pole = qualifying `qualifying_position` 1 and `sets_race_grid` true). They are secondary to points.

### Default views

Season page: a round list. Each round shows the winner of the race (`finish_position` 1, `session` `race`), the circuit, and the date. Selecting a round opens the detail.

Detail: tabs in this order, omitting a tab when the weekend has no rows for it: Qualifying, Sprint qualifying, Sprint, Race.

Race table columns: Pos, Driver, Constructor, Laps, Time or gap, Grid, Points, Status. A fastest-lap marker on that driver. Pit stops, laps led, and positions gained on the row when non-null, otherwise the em dash.

Qualifying table: Pos, Driver, Constructor, Q1, Q2, Q3.

Dataset page: the flat session table. Default columns: Season, Round, Grand Prix, Session, Pos, Driver, Constructor, Points.

### Shape example

Not a real classification.

```json
{
  "result_id": "f1_2015_1_race_driver-one",
  "season": "2015",
  "round": 1,
  "grand_prix": "Example Grand Prix",
  "session": "race",
  "driver_name": "Driver One",
  "constructor_name": "Example Racing",
  "grid": 3,
  "finish_position": 1,
  "classified": true,
  "outcome": "finished",
  "status": "Finished",
  "points": 25,
  "fastest_lap": false,
  "positions_gained": 2,
  "sets_race_grid": false
}
```

## 11. Tennis

Scope sentence: "The four Grand Slams from the 2015 Australian Open. Men's and women's singles, main draw, set by set."

Out of scope for v1: doubles, mixed, qualifying draws, and every tour event that is not a slam. A lucky loser or qualifier **who plays a main-draw match** is in scope. The qualifying match itself is not.

There is no 2015/16 key. Season `2015` means the four slams of calendar 2015, except Wimbledon 2020, which does not exist.

### Competitions

| `tournament_id` | Name | Surface |
| --- | --- | --- |
| `australian-open` | Australian Open | `hard` |
| `roland-garros` | Roland Garros | `clay` |
| `wimbledon` | Wimbledon | `grass` |
| `us-open` | US Open | `hard` |

Surface is constant per tournament and is still stored on every match so the CSV does not need a join.

### Grain

| Table | Grain |
| --- | --- |
| `tennis_matches` | One row per main-draw match |
| `tennis_sets` | One row per set played, including a partial set at retirement |

Sets won is not enough. The set table is required.

### Final-set rules

Store games and tiebreak points as played. Also store `final_set_rule`, derived from tournament and season, not typed per match:

| Tournament | Seasons | Deciding-set rule | `final_set_rule` |
| --- | --- | --- | --- |
| Australian Open | 2015–2018 | Advantage set, no tiebreak | `advantage` |
| Australian Open | 2019 onward | First to 10, win by 2, at 6–6 | `ten_point` |
| Roland Garros | 2015–2021 | Advantage set | `advantage` |
| Roland Garros | 2022 onward | 10-point tiebreak at 6–6 | `ten_point` |
| Wimbledon | 2015–2018 | Advantage set | `advantage` |
| Wimbledon | 2019 and 2021 | 7-point tiebreak at 12–12. 2020 was not played | `wimbledon_12_12` |
| Wimbledon | 2022 onward | 10-point tiebreak at 6–6 | `ten_point` |
| US Open | 2015–2021 | 7-point tiebreak at 6–6 in every set, including the deciding set | `seven_point` |
| US Open | 2022 onward | 10-point tiebreak at 6–6 in the deciding set. Earlier sets stay 7-point | `ten_point` |

Non-deciding sets at Wimbledon, Australian Open, and Roland Garros are 7-point tiebreaks at 6–6 throughout this window.

A 10-point match tiebreak is stored as games `7-6` (the way scoreboards record it) plus the tiebreak points. `tiebreak_type` on the set is `none`, `seven_point`, `ten_point`, or `wimbledon_12_12`.

### Players

`player_1` is the winner and `player_2` is the loser, including retirements, walkovers, and defaults. This matches the Sackmann files. `winner_id` must equal `player_1_id`. Validation fails if it does not.

`player_1_seed` and `player_2_seed` are integers or null. Unseeded is null, not 0.

`country_code` is the three-letter tour code (the code in the upstream file, which is not always ISO 3166). Do not "correct" `GER` to `DEU`.

`entry` is `direct`, `qualifier`, `lucky_loser`, `wildcard`, `special_exempt`, or null if the source does not say. This is a label on a main-draw player, not a qualifying match.

### Score grammar

`score_text` is generated from set rows so the two cannot drift.

Parser for upstream strings such as `6-4 7-6(5) 6-3`:

- Sets are separated by spaces.
- A set is `{games}-{games}` with an optional `(n)` which is the **set loser's** tiebreak points when the source only gives one number.
- Infer the winner's tiebreak points only in that case: if the loser has fewer points than the target (7 or 10), the winner has the target; if the loser has at least the target, the winner has loser + 2 (win by two). Set `tiebreak_points_inferred` true when this inference is used. If the source gives both numbers, store both and set the flag false.
- `W/O` or `WO`: walkover. No set rows. Stats null.
- `RET` after a partial score: retirement. Store completed sets and, if games were played in the unfinished set, one set with `partial` true.
- `DEF`: default. `completion` `default`.

`completion` is `completed`, `retirement`, `walkover`, or `default`.

`duration_minutes` is a whole number of minutes. Parse `1:58` as 118. If the source has no duration, null. Do not store seconds.

### Stats that are often missing

Every counting and percentage stat below is **nullable**. Public slam files regularly omit them for early rounds, and winners, unforced errors, and net points are missing more often than aces. Null means "not in the source". The UI hides a stat row when both players are null. If only one player has a value, show it and put an em dash on the other side. Do not zero-fill.

Store percentages as numbers 0–100, one decimal allowed, **and** store counts when the source has counts. If only a percentage was published, leave the counts null. Do not invert a percentage back into fake counts.

`break_points_faced` is the number of break points that player faced on their own serve. `break_points_saved` is the subset they saved. `break_points_converted` is the number they converted on the opponent's serve. When both faced and saved are non-null, saved is less than or equal to faced.

### Match fields, in CSV order

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `match_id` | string | no | |
| `tournament_id` | string | no | |
| `tournament` | string | no | |
| `season` | string | no | Four-digit year |
| `surface` | enum | no | `hard`, `clay`, `grass` |
| `round_code` | enum | no | `R128`, `R64`, `R32`, `R16`, `QF`, `SF`, `F` |
| `round` | string | no | "Round of 128", "Round of 64", "Round of 32", "Round of 16", "Quarter-final", "Semi-final", "Final" |
| `court` | string | yes | "Centre Court", "Rod Laver Arena", "Court Philippe-Chatrier", "Arthur Ashe Stadium", or null. Often missing on outside courts |
| `match_date` | date | yes | Often missing in the public files |
| `draw` | enum | no | `mens_singles`, `womens_singles` |
| `player_1_id` | string | no | Winner. Upstream player id when known |
| `player_1_name` | string | no | |
| `player_1_country` | string | yes | Three-letter tour code |
| `player_1_seed` | integer | yes | |
| `player_1_entry` | enum | yes | |
| `player_2_id` | string | no | Loser |
| `player_2_name` | string | no | |
| `player_2_country` | string | yes | |
| `player_2_seed` | integer | yes | |
| `player_2_entry` | enum | yes | |
| `winner_id` | string | no | Equals `player_1_id` |
| `completion` | enum | no | `completed`, `retirement`, `walkover`, `default` |
| `score_text` | string | no | Empty string for a walkover with no games |
| `duration_minutes` | integer | yes | |
| `final_set_rule` | enum | no | Derived |
| `p1_aces` | integer | yes | |
| `p2_aces` | integer | yes | |
| `p1_double_faults` | integer | yes | |
| `p2_double_faults` | integer | yes | |
| `p1_first_serve_in_pct` | number | yes | |
| `p2_first_serve_in_pct` | number | yes | |
| `p1_first_serve_won_pct` | number | yes | First-serve points won |
| `p2_first_serve_won_pct` | number | yes | |
| `p1_second_serve_won_pct` | number | yes | |
| `p2_second_serve_won_pct` | number | yes | |
| `p1_first_serve_in` | integer | yes | Count |
| `p2_first_serve_in` | integer | yes | |
| `p1_first_serve_total` | integer | yes | |
| `p2_first_serve_total` | integer | yes | |
| `p1_break_points_faced` | integer | yes | |
| `p2_break_points_faced` | integer | yes | |
| `p1_break_points_saved` | integer | yes | |
| `p2_break_points_saved` | integer | yes | |
| `p1_break_points_converted` | integer | yes | |
| `p2_break_points_converted` | integer | yes | |
| `p1_winners` | integer | yes | Often missing |
| `p2_winners` | integer | yes | |
| `p1_unforced_errors` | integer | yes | Often missing |
| `p2_unforced_errors` | integer | yes | |
| `p1_net_points_won` | integer | yes | Often missing |
| `p2_net_points_won` | integer | yes | |
| `p1_net_points_total` | integer | yes | |
| `p2_net_points_total` | integer | yes | |
| `p1_total_points_won` | integer | yes | |
| `p2_total_points_won` | integer | yes | |
| `p1_return_points_won` | integer | yes | |
| `p2_return_points_won` | integer | yes | |
| `p1_return_points_total` | integer | yes | |
| `p2_return_points_total` | integer | yes | |

UI labels for the percentages: "First serve in", "First-serve points won", "Second-serve points won". Counts of break points use "Break points faced", "Break points saved", "Break points converted".

### Set fields, in CSV order

| Field | Type | Null | Definition |
| --- | --- | --- | --- |
| `set_id` | string | no | `{match_id}_set_{set_number}` |
| `match_id` | string | no | |
| `tournament_id` | string | no | |
| `season` | string | no | |
| `draw` | enum | no | |
| `set_number` | integer | no | 1–5 |
| `p1_games` | integer | no | |
| `p2_games` | integer | no | |
| `p1_tiebreak_points` | integer | yes | |
| `p2_tiebreak_points` | integer | yes | |
| `tiebreak_points_inferred` | boolean | no | |
| `tiebreak_type` | enum | no | `none`, `seven_point`, `ten_point`, `wimbledon_12_12` |
| `set_winner` | enum | no | `p1` or `p2` |
| `partial` | boolean | no | True for an unfinished set at retirement |

### Default table columns

Date (or the em dash), Tournament, Round, Players (winner listed first, with seed if any), Score.

Dataset page filter chips: draw, tournament, round.

### Detail page

- Players with seed and country, score, completion if not `completed`.
- Set table: set number, games, tiebreak points in parentheses when present.
- Stat comparison for the match fields. Omit a row when both values are null.
- Duration and court as metadata, em dash when null.

### Shape example

Not a real match.

```json
{
  "match_id": "ten_wimbledon_2015_mens_singles_F_player-one_player-two",
  "tournament_id": "wimbledon",
  "tournament": "Wimbledon",
  "season": "2015",
  "surface": "grass",
  "round_code": "F",
  "draw": "mens_singles",
  "player_1_name": "Player One",
  "player_2_name": "Player Two",
  "winner_id": "player-one",
  "completion": "completed",
  "score_text": "6-4 6-4 6-4",
  "final_set_rule": "advantage",
  "p1_aces": null,
  "p1_winners": null
}
```

## 12. Seed and manifest

The seed exists so every page, empty filter, null stat, and download can be exercised. It is not a sample of "what a full season looks like" in volume.

Minimum contents. Use real matches transcribed from the public record when the app is built. **Do not put those scores in this spec.** The shape examples above are fictional and must not be shipped as the seed.

| Requirement | Why |
| --- | --- |
| At least one played match for every competition id in this document | The index must not be a list of dead links |
| One soccer match decided in extra time and one decided on penalties | Score lines |
| One soccer match with possession and cards filled, and one friendly or international with those stats null | Null versus zero |
| One cricket Test, one ODI, one T20I, one IPL match | The four classes |
| One cricket innings with a powerplay summary and one Test innings without | The limited-overs branch |
| One Formula 1 race and qualifying from 2015 or another non-sprint year, and one sprint weekend from 2023 or later | Nullable sprint |
| One tennis match per slam, at least one men's and one women's, one retirement, one match with serve stats and one with those stats null | Draws and nulls |
| A Nations League season from the cycle list, not a made-up in-between year | Season rules |
| No unplayed fixtures | Archive rule |

`data/seed/` layout:

```
data/manifest.json
data/seed/soccer_matches.json
data/seed/cricket_matches.json
data/seed/cricket_innings.json
data/seed/cricket_batting.json
data/seed/cricket_bowling.json
data/seed/f1_session_results.json
data/seed/tennis_matches.json
data/seed/tennis_sets.json
```

Catalog of competitions and the season-key rules live in code (`data/catalog.ts`), not only in this document, and the tests in section 14 read the catalog.

Each seed array is a JSON array of objects with the CSV field names. Omit a key only if this spec marks it nullable; prefer explicit `null` so a missing key and a null value are not two states.

## 13. Build order

1. Scaffold Next.js, TypeScript, Tailwind, and shadcn. Apply the tokens and the four routes' shells, including 404, loading, and the seed banner.
2. Add the catalog and an empty-but-valid seed that already contains one soccer match, and the soccer season page plus CSV/JSON download.
3. Fill the seed to the minimum in section 12. Add cricket, Formula 1, and tennis tables, pages, and downloads.
4. Detail pages, full-season zip, and the validation script that fails the build on a broken seed.

Do not start with a live ingest.

## 14. Acceptance checks

- Season chips never show `2015-16` on a slam, a Grand Prix, or a cricket international. They never show a bare `2018` on the Premier League.
- Nations League chips are only the cycle keys in section 3.
- A penalties win does not add shootout goals to `home_goals` or `away_goals`, and `goal_difference` stays 0 when the score after extra time was level.
- `possession` equals `possession_home` whenever both are present.
- Counting-stat totals equal the splits when both splits exist.
- Null possession renders as an em dash and does not draw a bar. A real `0` attendance renders as `0`.
- Cricket tournament pages and format pages do not duplicate a match in an "all matches" export.
- A 2015 race has no sprint tab. A 2023 sprint weekend can show sprint qualifying, sprint, and race as separate sessions, and the sprint does not set the race grid.
- Tennis set rows exist for a completed match, and a stat that is null on both sides is not shown as 0-0.
- Wimbledon 2020 is not a season with a fabricated champion. It is absent.
- Filtered CSV headers match the field order in this spec. JSON keys match. Nulls are empty cells in CSV and `null` in JSON.
- The seed banner is visible while `mode` is `seed`.
- Desktop shows a table. Below `md`, the same rows are cards. Download still works.
- Each sport page uses only that sport's accent.
- Loading, empty filter, failed load, and 404 use the copy in section 5.
- No request in the first build requires an API key.

## 15. Assumptions to confirm

These were decided in this spec so the build does not stop to ask. Any one of them can change without rewriting the rest of the schema, except where noted.

- **Working name.** Pitchbook is a working title.
- **Women's cricket is out of v1.** Men's Tests, ODIs, T20Is, and the IPL only. The Women's Premier League is out.
- **Women's soccer is out of v1.** Senior men's competitions only. Women's slams in tennis are in scope; tennis is the exception, because the four slams were specified as both draws.
- **Tennis doubles, mixed, and qualifying matches are out of v1.** Main-draw singles only. A qualifier who reached the main draw is included.
- **Soccer qualifying is out.** World Cup, Euros, and Copa América mean the final tournaments. Summer qualifying rounds of the UEFA club competitions are out. The knockout play-off round inside the 2024-25 league-phase format is in.
- **Club friendlies, youth internationals, The Hundred, BBL, PSL, F2, F3, and F1 Academy are out.**
- **Home and away splits** are stored for countable soccer team stats, and the requested names are the match totals. Possession's unsuffixed field is the home percentage, because a combined possession is not a statistic.
- **`signed_goal_difference`** is stored next to absolute `goal_difference`. Absolute alone cannot be summed.
- **Shootout goals** sit in `home_shootout` and `away_shootout` and are not added to `home_goals` or `away_goals`.
- **A second yellow** counts as two yellows and one red. A straight red counts as a red only.
- **No soccer goalscorer table and no lineup table in v1.** Managers, starting formations, and MOTM only.
- **Season boundaries** are the ones in section 3: split year `2015-16` for club soccer, Nations League, and friendlies; edition year for World Cup, Euros, and Copa América (Euro 2020 stays `2020`); calendar year for cricket internationals, the IPL, Formula 1, and slams. Formula 1 and tennis do not have a 2015/16 season. WTC browse keys are cycles.
- **Copa América 2015 and the 2015 Cricket World Cup are outside the window** because both finished before 1 August 2015. Copa América 2016 is in.
- **The first build is a seed**, not a full backfill. The UI says so. A later ingest uses the same field names.
- **No ball-by-ball table and no telemetry in v1.** An offline cricket ingest may read deliveries to compute cards and then drop them.
- **Cricket is four physical tables** (match, innings, batting, bowling), and a match is stored once and filtered into tournament pages.
- **Formula 1 points are the official figures**, not a recompute from position. Practice sessions are omitted. Tyre stints are optional.
- **Tennis `player_1` is the winner**, to match the public files.
- **English only. Dark theme only.** Dates are venue civil dates.
- **Closed stat lists.** Do not add expected goals, shots, or corners while implementing v1.
