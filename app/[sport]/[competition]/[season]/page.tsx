import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { columnsFor } from "@/components/columns";
import { Downloads } from "@/components/downloads";
import { EmptyState } from "@/components/empty-state";
import { Filters as FilterBar } from "@/components/filters";
import { ResultList } from "@/components/result-list";
import { SeasonChips } from "@/components/season-chips";
import { SeedBanner } from "@/components/seed-banner";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  competitionById,
  competitionName,
  isSport,
  sampleCaption,
  type SportId,
} from "@/data/catalog";
import { activeQuery, downloadSearch, readFilters, type Filters } from "@/lib/filters";
import { displayDate, pointsText, text } from "@/lib/format";
import { f1Rounds, f1SeasonHasRows, seasonIsOpen, seasonRows } from "@/lib/query";
import { constructorStandings, driverStandings } from "@/lib/standings";
import { manifestSeasons } from "@/lib/store";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sport: string; competition: string; season: string }>;
}): Promise<Metadata> {
  const { sport, competition, season } = await params;
  if (!isSport(sport)) return {};
  return { title: `${competitionName(competition, season)} ${season}` };
}

export default async function SeasonPage({
  params,
  searchParams,
}: {
  params: Promise<{ sport: string; competition: string; season: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { sport, competition, season } = await params;
  if (!isSport(sport)) notFound();
  const entry = competitionById(competition);
  if (!entry || entry.sport !== sport) notFound();
  if (!seasonIsOpen(sport, competition, season)) notFound();
  const filters = readFilters(await searchParams);
  const path = `/${sport}/${competition}/${season}`;
  const query = downloadSearch(filters, { competition, season });
  const title = competitionName(competition, season);

  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-6 md:px-6">
      <SeedBanner />
      <h1 className="text-2xl font-semibold tracking-tight">
        {title} {season}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {sampleCaption(entry, manifestSeasons(sport, competition))}
      </p>
      <div className="mt-4">
        <SeasonChips
          sport={sport}
          competition={competition}
          season={season}
          seasons={manifestSeasons(sport, competition)}
        />
      </div>
      <Suspense fallback={<Input disabled placeholder="Search names" aria-label="Search names" />}>
        <FilterBar sport={sport} filters={filters} showScope={false} showDate={sport !== "f1"} />
      </Suspense>
      {sport === "f1" ? (
        <F1Season season={season} filters={filters} path={path} />
      ) : (
        <MatchSeason sport={sport} competition={competition} season={season} filters={filters} path={path} title={title} />
      )}
      <Downloads
        csvHref={`/${sport}/dataset/download.csv${query}`}
        jsonHref={`/${sport}/dataset/download.json${query}`}
        zipHref={`${path}/download.zip`}
        fullEnabled
        disabled={rowCount(sport, competition, season, filters) === 0}
      />
      {sport === "f1" ? <Standings season={season} /> : null}
    </main>
  );
}

function rowCount(sport: SportId, competition: string, season: string, filters: Filters): number {
  if (sport === "f1") return f1Rounds(season, filters).length;
  return seasonRows(sport, competition, season, filters).filtered.length;
}

function MatchSeason({
  sport,
  competition,
  season,
  filters,
  path,
  title,
}: {
  sport: SportId;
  competition: string;
  season: string;
  filters: Filters;
  path: string;
  title: string;
}) {
  const { all, filtered } = seasonRows(sport, competition, season, filters);
  if (all.length === 0) {
    return <EmptyState sentence="No played matches are in the seed for this season." />;
  }
  if (filtered.length === 0) {
    const query = activeQuery(filters);
    return (
      <EmptyState
        sentence={query ? `No names match "${filters.q}".` : "Nothing matches these filters."}
        clearHref={path}
      />
    );
  }
  return (
    <ResultList
      caption={`${title} ${season}`}
      columns={columnsFor(sport, sport === "soccer")}
      items={filtered}
      rowKey={(row) => String(row.match_id)}
      href={(row) => `${path}/${row.match_id}`}
    />
  );
}

function F1Season({
  season,
  filters,
  path,
}: {
  season: string;
  filters: Filters;
  path: string;
}) {
  const rounds = f1Rounds(season, filters);
  if (!f1SeasonHasRows(season)) {
    return <EmptyState sentence="No played matches are in the seed for this season." />;
  }
  if (rounds.length === 0) {
    const query = activeQuery(filters);
    return (
      <EmptyState
        sentence={query ? `No names match "${filters.q}".` : "Nothing matches these filters."}
        clearHref={path}
      />
    );
  }
  const leader = filters.session && filters.session !== "race" ? "Session leader" : "Race winner";
  return (
    <ResultList
      caption={`FIA Formula 1 World Championship ${season}`}
      columns={[
        {
          header: "Round",
          align: "right",
          link: true,
          cell: (round) => <span className="tabular-nums">{round.round}</span>,
        },
        { header: "Grand Prix", cell: (round) => round.grandPrix },
        { header: "Circuit", cell: (round) => round.circuit },
        { header: "Date", cell: (round) => displayDate(round.date) },
        { header: leader, cell: (round) => text(round.winner) },
      ]}
      items={rounds}
      rowKey={(round) => String(round.round)}
      href={(round) => `${path}/${round.round}`}
    />
  );
}

function Standings({ season }: { season: string }) {
  const drivers = driverStandings(season);
  const constructors = constructorStandings(season);
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">Points standings</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Ranked by points, then race wins, then best finish. This is the archive order, summed from sprint and race points in the seed.
      </p>
      <div className="mt-4 overflow-x-auto">
        <Table>
          <caption className="mb-2 caption-top text-left text-sm text-muted-foreground">
            Driver points standings, {season}
          </caption>
          <TableHeader>
            <TableRow>
              {["Pos", "Driver", "Constructor", "Points", "Wins", "Best", "Poles", "Fastest laps"].map(
                (header) => (
                  <TableHead key={header} className={header === "Driver" || header === "Constructor" ? "text-left" : "text-right"}>
                    {header}
                  </TableHead>
                ),
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {drivers.map((driver) => (
              <TableRow key={driver.driverId}>
                <TableCell className="text-right font-semibold tabular-nums text-[var(--sport)]">
                  {driver.rank}
                </TableCell>
                <TableCell>{driver.driverName}</TableCell>
                <TableCell>{driver.constructors.join(", ")}</TableCell>
                <TableCell className="text-right tabular-nums">{pointsText(driver.points)}</TableCell>
                <TableCell className="text-right tabular-nums">{driver.wins}</TableCell>
                <TableCell className="text-right tabular-nums">{driver.best ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{driver.poles}</TableCell>
                <TableCell className="text-right tabular-nums">{driver.fastestLaps}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-6 overflow-x-auto">
        <Table>
          <caption className="mb-2 caption-top text-left text-sm text-muted-foreground">
            Constructor points standings, {season}
          </caption>
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">Pos</TableHead>
              <TableHead>Constructor</TableHead>
              <TableHead className="text-right">Points</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {constructors.map((constructor) => (
              <TableRow key={constructor.constructorId}>
                <TableCell className="text-right font-semibold tabular-nums text-[var(--sport)]">
                  {constructor.rank}
                </TableCell>
                <TableCell>{constructor.constructorName}</TableCell>
                <TableCell className="text-right tabular-nums">{pointsText(constructor.points)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
