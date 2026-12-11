import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { F1Sessions } from "@/components/f1-sessions";
import { MatchDetail } from "@/components/match-detail";
import { competitionById, competitionName, isSport } from "@/data/catalog";
import { displayDate, text } from "@/lib/format";
import { f1RoundRows, findMatch, seasonIsOpen } from "@/lib/query";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sport: string; competition: string; season: string; event: string }>;
}): Promise<Metadata> {
  const { sport, competition, season, event } = await params;
  if (!isSport(sport) || !seasonIsOpen(sport, competition, season)) return {};
  if (sport === "f1") {
    const rows = f1RoundRows(season, Number(event));
    return { title: rows[0] ? String(rows[0].grand_prix) : "Grand Prix" };
  }
  const row = findMatch(sport, competition, season, event);
  if (!row) return {};
  if (sport === "soccer") return { title: `${row.home_team} vs ${row.away_team}` };
  if (sport === "cricket") return { title: `${row.team_1} vs ${row.team_2}` };
  return { title: `${row.player_1_name} vs ${row.player_2_name}` };
}

export default async function DetailPage({
  params,
}: {
  params: Promise<{ sport: string; competition: string; season: string; event: string }>;
}) {
  const { sport, competition, season, event } = await params;
  if (!isSport(sport)) notFound();
  const entry = competitionById(competition);
  if (!entry || entry.sport !== sport) notFound();
  if (!seasonIsOpen(sport, competition, season)) notFound();

  if (sport === "f1") {
    const round = Number(event);
    if (!Number.isInteger(round)) notFound();
    const rows = f1RoundRows(season, round);
    if (rows.length === 0) notFound();
    const race = rows.find((row) => row.session === "race");
    return (
      <main className="mx-auto w-full max-w-[1120px] px-4 py-6 md:px-6">
        <p className="mb-3 text-sm">
          <Link href={`/f1/${competition}/${season}`} className="text-[var(--sport)]">
            {competitionName(competition, season)} {season}
          </Link>
        </p>
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          <span className="tabular-nums text-[var(--sport)]">R{round}</span> {text(rows[0]?.grand_prix)}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {text(rows[0]?.circuit)}, {text(rows[0]?.country)}
          {race ? ` · ${displayDate(race.session_date)}` : ""}
        </p>
        <div className="mt-6">
          <F1Sessions rows={rows} />
        </div>
      </main>
    );
  }

  const row = findMatch(sport, competition, season, event);
  if (!row) notFound();
  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-6 md:px-6">
      <MatchDetail sport={sport} competitionId={competition} season={season} row={row} />
    </main>
  );
}
