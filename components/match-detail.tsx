import Link from "next/link";
import { competitionName, type SportId } from "@/data/catalog";
import {
  completionLabel,
  countText,
  decidedWords,
  displayDate,
  EM,
  percentText,
  playerLabel,
  resultLabel,
  soccerScore,
  soccerScoreName,
  text,
} from "@/lib/format";
import { tables } from "@/lib/store";
import type { Row } from "@/lib/types";

export function MatchDetail({
  sport,
  competitionId,
  season,
  row,
}: {
  sport: SportId;
  competitionId: string;
  season: string;
  row: Row;
}) {
  return (
    <article>
      <p className="mb-3 text-sm">
        <Link
          href={`/${sport}/${competitionId}/${season}`}
          className="text-[var(--sport)]"
        >
          {competitionName(competitionId, season)} {season}
        </Link>
      </p>
      {sport === "soccer" ? <SoccerDetail row={row} /> : null}
      {sport === "cricket" ? <CricketDetail row={row} /> : null}
      {sport === "tennis" ? <TennisDetail row={row} /> : null}
    </article>
  );
}

function SoccerDetail({ row }: { row: Row }) {
  const words = decidedWords(row.decided_by);
  const regulationDiffers =
    row.home_goals !== row.home_goals_regulation ||
    row.away_goals !== row.away_goals_regulation;
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
        <span>{text(row.home_team)}</span>{" "}
        <span
          className="tabular-nums text-[var(--sport)]"
          aria-label={soccerScoreName(row)}
        >
          {soccerScore(row)}
        </span>{" "}
        <span>{text(row.away_team)}</span>
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {resultLabel(row.result)}
        {words ? ` · ${words}` : ""}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {[row.competition, row.season, row.round, displayDate(row.date), text(row.venue)]
          .filter((part) => part && part !== EM)
          .join(" · ")}
      </p>
      {regulationDiffers ? (
        <p className="mt-3 text-sm">
          After 90 minutes: {countText(row.home_goals_regulation)}–
          {countText(row.away_goals_regulation)}
        </p>
      ) : null}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <TeamSheet
          name={text(row.home_team)}
          manager={row.home_manager}
          formation={row.home_formation}
        />
        <TeamSheet
          name={text(row.away_team)}
          manager={row.away_manager}
          formation={row.away_formation}
        />
      </div>
      <div className="mt-6">
        <Possession home={row.possession_home} away={row.possession_away} />
      </div>
      <div className="mt-6 space-y-2">
        <CountingStat
          label="Yellow cards"
          total={row.yellow_cards}
          home={row.yellow_cards_home}
          away={row.yellow_cards_away}
        />
        <CountingStat
          label="Red cards"
          total={row.red_cards}
          home={row.red_cards_home}
          away={row.red_cards_away}
        />
        <CountingStat label="Fouls" total={row.fouls} home={row.fouls_home} away={row.fouls_away} />
        <CountingStat
          label="Offsides"
          total={row.offsides}
          home={row.offsides_home}
          away={row.offsides_away}
        />
        <CountingStat
          label="Tackles"
          total={row.tackles}
          home={row.tackles_home}
          away={row.tackles_away}
        />
        <CountingStat
          label="Interceptions"
          total={row.interceptions}
          home={row.interceptions_home}
          away={row.interceptions_away}
        />
      </div>
      <p className="mt-4 text-sm">Player of the match: {text(row.motm)}</p>
      <DatasetFields
        rows={[
          ["goal_difference", countText(row.goal_difference)],
          ["signed_goal_difference", countText(row.signed_goal_difference)],
          ["match_id", text(row.match_id)],
        ]}
      />
    </>
  );
}

function TeamSheet({
  name,
  manager,
  formation,
}: {
  name: string;
  manager: Row[string];
  formation: Row[string];
}) {
  return (
    <div className="border border-border bg-card p-3">
      <p className="font-medium">{name}</p>
      <p className="text-sm text-muted-foreground">{text(manager)}</p>
      <p className="text-sm tabular-nums text-muted-foreground">{text(formation)}</p>
    </div>
  );
}

function Possession({ home, away }: { home: Row[string]; away: Row[string] }) {
  if (typeof home !== "number" && typeof away !== "number") return null;
  return (
    <div>
      <p className="mb-1 text-sm text-muted-foreground">Possession</p>
      <div className="mb-2 flex justify-between text-sm font-semibold tabular-nums text-[var(--sport)]">
        <span>{typeof home === "number" ? `${home}%` : EM}</span>
        <span>{typeof away === "number" ? `${away}%` : EM}</span>
      </div>
      {typeof home === "number" ? (
        <div className="flex h-2 overflow-hidden bg-white/10" aria-hidden="true">
          <div
            className="bg-[var(--sport)]"
            style={{ width: `${Math.min(100, Math.max(0, home))}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

function CountingStat({
  label,
  total,
  home,
  away,
}: {
  label: string;
  total: Row[string];
  home: Row[string];
  away: Row[string];
}) {
  if (home == null && away == null && typeof total === "number") {
    return (
      <p className="text-sm">
        {label}: {countText(total)}
      </p>
    );
  }
  return (
    <div className="grid grid-cols-[4rem_1fr_4rem] items-center text-sm">
      <span className="text-right tabular-nums">{countText(home)}</span>
      <span className="text-center text-muted-foreground">{label}</span>
      <span className="tabular-nums">{countText(away)}</span>
    </div>
  );
}

function CricketDetail({ row }: { row: Row }) {
  const id = String(row.match_id);
  const innings = tables.cricket_innings
    .filter((item) => item.match_id === id)
    .sort((a, b) => Number(a.innings_number) - Number(b.innings_number));
  const tossTeam =
    row.toss_winner_id === row.team_1_id
      ? row.team_1
      : row.toss_winner_id === row.team_2_id
        ? row.team_2
        : null;
  const decision = row.toss_decision === "bat" ? "bat" : row.toss_decision === "field" ? "field" : null;
  const format =
    row.format === "test" ? "Test" : row.format === "odi" ? "ODI" : row.format === "t20" ? "T20" : text(row.format);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
        {text(row.team_1)} vs {text(row.team_2)}
      </h1>
      <p className="mt-2 text-lg font-semibold text-[var(--sport)]">{text(row.result_text)}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {format} · {displayDate(row.start_date)}
        {row.end_date !== row.start_date ? ` – ${displayDate(row.end_date)}` : ""} · {text(row.venue)}
      </p>
      <p className="mt-2 text-sm">
        {tossTeam && decision
          ? `${tossTeam} won the toss and chose to ${decision}.`
          : `Toss ${EM}`}
      </p>
      <p className="mt-1 text-sm">
        Player of the match: {text(row.motm)}
        {row.motm_joint ? `, ${row.motm_joint}` : ""}
      </p>
      <div className="mt-6 space-y-6">
        {innings.map((item) => (
          <Innings key={String(item.innings_id)} innings={item} />
        ))}
      </div>
      <DatasetFields
        rows={[
          ["match_id", text(row.match_id)],
          ["method", text(row.method)],
          ["source_match_id", text(row.source_match_id)],
        ]}
      />
    </>
  );
}

function Innings({ innings }: { innings: Row }) {
  const id = String(innings.innings_id);
  const batters = tables.cricket_batting.filter((row) => row.innings_id === id);
  const bowlers = tables.cricket_bowling.filter((row) => row.innings_id === id);
  const played = batters.filter((row) => row.dismissal !== "did_not_bat");
  const unused = batters.filter((row) => row.dismissal === "did_not_bat");
  const powerplay =
    innings.powerplay_overs != null &&
    innings.powerplay_runs != null &&
    innings.powerplay_wickets != null;
  return (
    <section className="border border-border bg-card p-3">
      <h2 className="font-medium">
        {innings.innings_kind === "super_over" ? "Super over · " : ""}
        {text(innings.batting_team)}
      </h2>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--sport)]">
        {innings.runs}/{innings.wickets} ({text(innings.overs)})
      </p>
      <p className="text-sm text-muted-foreground">
        Run rate {countText(innings.run_rate)} · {text(innings.closure)}
        {typeof innings.target === "number" ? ` · Target ${innings.target}` : ""}
        {innings.followed_on === true ? " · Followed on" : ""}
      </p>
      <p className="text-sm text-muted-foreground">
        Extras {countText(innings.extras_total)} (b {countText(innings.extras_bye)}, lb{" "}
        {countText(innings.extras_leg_bye)}, w {countText(innings.extras_wide)}, nb{" "}
        {countText(innings.extras_no_ball)}, p {countText(innings.extras_penalty)})
      </p>
      {powerplay ? (
        <p className="text-sm">
          Powerplay ({countText(innings.powerplay_overs)}): {countText(innings.powerplay_runs)}/
          {countText(innings.powerplay_wickets)}
        </p>
      ) : null}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">{text(innings.batting_team)} batting</caption>
          <tbody>
            {played.map((batter) => (
              <tr key={String(batter.batting_id)} className="border-t border-border">
                <td className="py-1 pr-2">
                  {text(batter.player_name)}
                  {batter.is_captain === true ? " (c)" : ""}
                  {batter.is_keeper === true ? " †" : ""}
                </td>
                <td className="py-1 text-muted-foreground">{dismissalText(batter)}</td>
                <td className="py-1 text-right font-semibold tabular-nums text-[var(--sport)]">
                  {countText(batter.runs)}
                </td>
                <td className="py-1 text-right tabular-nums text-muted-foreground">
                  {countText(batter.balls)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {unused.length > 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Did not bat: {unused.map((batter) => text(batter.player_name)).join(", ")}
        </p>
      ) : null}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">{text(innings.bowling_team)} bowling</caption>
          <tbody>
            {bowlers.map((bowler) => (
              <tr key={String(bowler.bowling_id)} className="border-t border-border">
                <td className="py-1">{text(bowler.player_name)}</td>
                <td className="py-1 text-right tabular-nums">{text(bowler.overs)}</td>
                <td className="py-1 text-right tabular-nums">{countText(bowler.maidens)}</td>
                <td className="py-1 text-right tabular-nums">{countText(bowler.runs)}</td>
                <td className="py-1 text-right font-semibold tabular-nums text-[var(--sport)]">
                  {countText(bowler.wickets)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function dismissalText(batter: Row): string {
  const kind = String(batter.dismissal).replaceAll("_", " ");
  if (batter.dismissal === "not_out") return "not out";
  const bowler = typeof batter.bowler_name === "string" ? ` b ${batter.bowler_name}` : "";
  const fielder = typeof batter.fielder_name === "string" ? ` ${batter.fielder_name}` : "";
  if (batter.dismissal === "caught") return `c${fielder}${bowler}`;
  if (batter.dismissal === "run_out") return `run out${fielder}`;
  if (batter.dismissal === "stumped") return `st${fielder}${bowler}`;
  return `${kind}${bowler}`;
}

function TennisDetail({ row }: { row: Row }) {
  const sets = tables.tennis_sets
    .filter((set) => set.match_id === row.match_id)
    .sort((a, b) => Number(a.set_number) - Number(b.set_number));
  const note = completionLabel(row.completion);
  const stats: [string, Row[string], Row[string], "count" | "percent"][] = [
    ["Aces", row.p1_aces, row.p2_aces, "count"],
    ["Double faults", row.p1_double_faults, row.p2_double_faults, "count"],
    ["First serve in", row.p1_first_serve_in_pct, row.p2_first_serve_in_pct, "percent"],
    ["First-serve points won", row.p1_first_serve_won_pct, row.p2_first_serve_won_pct, "percent"],
    ["Second-serve points won", row.p1_second_serve_won_pct, row.p2_second_serve_won_pct, "percent"],
    ["Break points faced", row.p1_break_points_faced, row.p2_break_points_faced, "count"],
    ["Break points saved", row.p1_break_points_saved, row.p2_break_points_saved, "count"],
    ["Break points converted", row.p1_break_points_converted, row.p2_break_points_converted, "count"],
    ["Winners", row.p1_winners, row.p2_winners, "count"],
    ["Unforced errors", row.p1_unforced_errors, row.p2_unforced_errors, "count"],
    ["Net points won", row.p1_net_points_won, row.p2_net_points_won, "count"],
    ["Net points", row.p1_net_points_total, row.p2_net_points_total, "count"],
    ["Total points won", row.p1_total_points_won, row.p2_total_points_won, "count"],
    ["Return points won", row.p1_return_points_won, row.p2_return_points_won, "count"],
    ["Return points", row.p1_return_points_total, row.p2_return_points_total, "count"],
  ];
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
        {playerLabel(row.player_1_name, row.player_1_seed)}
      </h1>
      <p className="mt-1 text-xl text-muted-foreground">
        {playerLabel(row.player_2_name, row.player_2_seed)}
      </p>
      <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight text-[var(--sport)] md:text-4xl">
        {text(row.score_text)}
      </p>
      {note ? <p className="mt-1 text-sm">{note}</p> : null}
      <p className="mt-2 text-sm text-muted-foreground">
        {text(row.tournament)} · {text(row.round)} · {text(row.season)} · Court {text(row.court)} ·{" "}
        {typeof row.duration_minutes === "number" ? `${row.duration_minutes} min` : EM}
      </p>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="mb-2 text-left text-muted-foreground">Sets</caption>
          <thead>
            <tr className="text-muted-foreground">
              <th className="py-1 text-left font-normal">Set</th>
              <th className="py-1 text-right font-normal">Games</th>
              <th className="py-1 text-right font-normal">Tiebreak</th>
            </tr>
          </thead>
          <tbody>
            {sets.map((set) => (
              <tr key={String(set.set_id)} className="border-t border-border">
                <td className="py-1">{set.set_number}{set.partial === true ? " (partial)" : ""}</td>
                <td className="py-1 text-right font-semibold tabular-nums text-[var(--sport)]">
                  {set.p1_games}–{set.p2_games}
                </td>
                <td className="py-1 text-right tabular-nums">
                  {typeof set.p1_tiebreak_points === "number" &&
                  typeof set.p2_tiebreak_points === "number"
                    ? `${set.p1_tiebreak_points}–${set.p2_tiebreak_points}`
                    : EM}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 space-y-1">
        {stats.map(([label, left, right, kind]) => {
          if (left == null && right == null) return null;
          const show = kind === "percent" ? percentText : countText;
          return (
            <div key={label} className="grid grid-cols-[4.5rem_1fr_4.5rem] text-sm">
              <span className="text-right tabular-nums">{show(left)}</span>
              <span className="text-center text-muted-foreground">{label}</span>
              <span className="tabular-nums">{show(right)}</span>
            </div>
          );
        })}
      </div>
      <DatasetFields
        rows={[
          ["match_id", text(row.match_id)],
          ["winner_id", text(row.winner_id)],
          ["final_set_rule", text(row.final_set_rule)],
        ]}
      />
    </>
  );
}

function DatasetFields({ rows }: { rows: [string, string][] }) {
  const body = (
    <dl className="mt-2 space-y-1 text-sm">
      {rows.map(([field, value]) => (
        <div key={field} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{field}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className="mt-8">
      <div className="hidden md:block">
        <h2 className="text-sm font-medium">Dataset fields</h2>
        {body}
      </div>
      <details className="border border-border bg-card p-3 md:hidden">
        <summary className="cursor-pointer text-sm font-medium">Dataset fields</summary>
        {body}
      </details>
    </div>
  );
}
