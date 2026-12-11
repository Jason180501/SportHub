import type { Cell, Row } from "@/lib/types";

export const EM = "—";

export function text(value: Cell | undefined): string {
  if (value === null || value === undefined || value === "") return EM;
  return String(value);
}

export function countText(value: Cell | undefined): string {
  if (typeof value !== "number") return EM;
  return Number.isInteger(value) ? String(value) : String(value);
}

export function percentText(value: Cell | undefined): string {
  if (typeof value !== "number") return EM;
  return `${countText(value)}%`;
}

export function displayDate(value: Cell | undefined): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return EM;
  }
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const [, month, day] = value.split("-");
  return `${Number(day)} ${months[Number(month) - 1]} ${value.slice(0, 4)}`;
}

export function resultLabel(result: Cell | undefined): string {
  if (result === "home_win") return "Home win";
  if (result === "away_win") return "Away win";
  if (result === "draw") return "Draw";
  return EM;
}

export function decidedWords(value: Cell | undefined): string | null {
  if (value === "extra_time") return "After extra time";
  if (value === "penalties") return "After penalties";
  if (value === "awarded") return "Awarded";
  return null;
}

export function soccerScore(row: Row): string {
  if (typeof row.home_goals !== "number" || typeof row.away_goals !== "number") {
    return EM;
  }
  let score = `${row.home_goals}–${row.away_goals}`;
  if (row.decided_by === "extra_time") score += " AET";
  if (
    row.decided_by === "penalties" &&
    typeof row.home_shootout === "number" &&
    typeof row.away_shootout === "number"
  ) {
    score += ` (${row.home_shootout}–${row.away_shootout} pens)`;
  }
  return score;
}

export function soccerScoreName(row: Row): string {
  return `${text(row.home_team)} ${countText(row.home_goals)}, ${text(row.away_team)} ${countText(row.away_goals)}, ${resultLabel(row.result)}`;
}

const SESSION_LABELS: Record<string, string> = {
  qualifying: "Qualifying",
  sprint_qualifying: "Sprint qualifying",
  sprint: "Sprint",
  race: "Race",
};

export function sessionLabel(session: Cell | undefined): string {
  if (typeof session !== "string") return EM;
  return SESSION_LABELS[session] ?? session;
}

export function pointsText(value: Cell | undefined): string {
  if (typeof value !== "number") return EM;
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function playerLabel(name: Cell | undefined, seed: Cell | undefined): string {
  const label = text(name);
  if (typeof seed !== "number") return label;
  return `${label} (${seed})`;
}

export function completionLabel(value: Cell | undefined): string | null {
  if (value === "retirement") return "Retirement";
  if (value === "walkover") return "Walkover";
  if (value === "default") return "Default";
  return null;
}

export function drawLabel(value: string): string {
  if (value === "mens_singles") return "Men's singles";
  if (value === "womens_singles") return "Women's singles";
  return value;
}

function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`;
}

export function expectedCricketResult(row: Row): string {
  if (row.method === "draw") return "Match drawn";
  if (row.method === "tie") return "Match tied";
  if (row.method === "no_result") return "No result";
  const winner =
    row.winner_team_id === row.team_1_id
      ? String(row.team_1)
      : row.winner_team_id === row.team_2_id
        ? String(row.team_2)
        : "";
  if (row.method === "super_over") return `${winner} won by super over`;
  const dls = row.method === "dls" ? " (DLS)" : "";
  if (row.margin_kind === "innings_and_runs" && typeof row.margin_runs === "number") {
    return `${winner} won by an innings and ${row.margin_runs} ${plural(row.margin_runs, "run")}${dls}`;
  }
  if (row.margin_kind === "wickets" && typeof row.margin_wickets === "number") {
    return `${winner} won by ${row.margin_wickets} ${plural(row.margin_wickets, "wicket")}${dls}`;
  }
  if (row.margin_kind === "runs" && typeof row.margin_runs === "number") {
    return `${winner} won by ${row.margin_runs} ${plural(row.margin_runs, "run")}${dls}`;
  }
  return "";
}

export function expectedTennisScore(sets: Row[]): string {
  return [...sets]
    .sort((a, b) => Number(a.set_number) - Number(b.set_number))
    .map((set) => {
      let piece = `${set.p1_games}-${set.p2_games}`;
      if (
        typeof set.p1_tiebreak_points === "number" &&
        typeof set.p2_tiebreak_points === "number"
      ) {
        const loser =
          set.set_winner === "p2"
            ? set.p1_tiebreak_points
            : set.p2_tiebreak_points;
        piece += `(${loser})`;
      }
      return piece;
    })
    .join(" ");
}

export function expectedFinalSetRule(tournamentId: string, season: string): string {
  const year = Number(season);
  if (tournamentId === "australian-open") {
    return year <= 2018 ? "advantage" : "ten_point";
  }
  if (tournamentId === "roland-garros") {
    return year <= 2021 ? "advantage" : "ten_point";
  }
  if (tournamentId === "wimbledon") {
    if (year <= 2018) return "advantage";
    if (year === 2019 || year === 2021) return "wimbledon_12_12";
    return "ten_point";
  }
  if (tournamentId === "us-open") {
    return year <= 2021 ? "seven_point" : "ten_point";
  }
  return "";
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
