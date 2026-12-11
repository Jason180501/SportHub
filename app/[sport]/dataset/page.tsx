import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { columnsFor } from "@/components/columns";
import { Downloads } from "@/components/downloads";
import { EmptyState } from "@/components/empty-state";
import { Filters as FilterBar } from "@/components/filters";
import { ResultList } from "@/components/result-list";
import { SeedBanner } from "@/components/seed-banner";
import { Input } from "@/components/ui/input";
import {
  ATTRIBUTION,
  compareSeasons,
  competitionName,
  competitionsFor,
  isSport,
  sportById,
  type SportId,
} from "@/data/catalog";
import { activeQuery, downloadSearch, readFilters, type Filters } from "@/lib/filters";
import { datasetRows, seasonIsOpen } from "@/lib/query";
import { manifestSeasons } from "@/lib/store";
import type { Row } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sport: string }>;
}): Promise<Metadata> {
  const { sport } = await params;
  if (!isSport(sport)) return {};
  return { title: `${sportById(sport)?.name ?? "Sport"} dataset` };
}

export default async function DatasetPage({
  params,
  searchParams,
}: {
  params: Promise<{ sport: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { sport } = await params;
  if (!isSport(sport)) notFound();
  const filters = readFilters(await searchParams);
  const { filtered } = datasetRows(sport, filters);
  const competitions = competitionsFor(sport).map((competition) => ({
    value: competition.id,
    label: competition.name,
  }));
  const seasonSource = filters.competition
    ? manifestSeasons(sport, filters.competition)
    : [...new Set(competitionsFor(sport).flatMap((competition) => manifestSeasons(sport, competition.id)))];
  const seasons = [...seasonSource]
    .sort((a, b) => compareSeasons(b, a))
    .map((season) => ({ value: season, label: season }));
  const query = downloadSearch(filters);
  const fullEnabled = Boolean(
    filters.competition &&
      filters.season &&
      seasonIsOpen(sport, filters.competition, filters.season),
  );
  const caption = `${filters.competition ? competitionName(filters.competition, filters.season) : "All competitions"}, ${filters.season ?? "all seasons"}`;

  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-6 md:px-6">
      <SeedBanner />
      <h1 className="text-2xl font-semibold tracking-tight">Dataset</h1>
      <p className="mt-2 text-sm text-muted-foreground">{ATTRIBUTION[sport]}</p>
      <div className="mt-4">
        <Suspense fallback={<Input disabled placeholder="Search names" aria-label="Search names" />}>
          <FilterBar
            sport={sport}
            filters={filters}
            competitions={competitions}
            seasons={seasons}
            showScope
            showDate={sport !== "f1"}
          />
        </Suspense>
      </div>
      {filtered.length === 0 ? (
        <EmptyCopy sport={sport} filters={filters} />
      ) : (
        <>
          <ResultList
            caption={caption}
            columns={columnsFor(sport, true)}
            items={filtered.slice(0, 400)}
            rowKey={(row) => String(sport === "f1" ? row.result_id : row.match_id)}
            href={(row) => detailHref(sport, row, filters)}
          />
          {filtered.length > 400 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Showing the first 400 of {filtered.length.toLocaleString("en-GB")} rows. The CSV and JSON downloads include every row in this filter.
            </p>
          ) : null}
        </>
      )}
      <Downloads
        csvHref={`/${sport}/dataset/download.csv${query}`}
        jsonHref={`/${sport}/dataset/download.json${query}`}
        zipHref={
          fullEnabled
            ? `/${sport}/${filters.competition}/${filters.season}/download.zip`
            : null
        }
        fullEnabled={fullEnabled}
        disabled={filtered.length === 0}
      />
    </main>
  );
}

function EmptyCopy({ sport, filters }: { sport: SportId; filters: Filters }) {
  const query = activeQuery(filters);
  if (query) {
    return (
      <EmptyState
        sentence={`No names match "${filters.q}".`}
        clearHref={`/${sport}/dataset`}
      />
    );
  }
  return (
    <EmptyState
      sentence="Nothing matches these filters."
      clearHref={`/${sport}/dataset`}
    />
  );
}

function detailHref(sport: SportId, row: Row, filters: Filters): string {
  if (sport === "f1") return `/f1/world-championship/${row.season}/${row.round}`;
  if (sport === "tennis") {
    return `/tennis/${row.tournament_id}/${row.season}/${row.match_id}`;
  }
  if (sport === "cricket") {
    if (filters.competition === "world-test-championship" && row.wtc_cycle) {
      return `/cricket/world-test-championship/${row.wtc_cycle}/${row.match_id}`;
    }
    if (filters.competition && filters.season) {
      return `/cricket/${filters.competition}/${filters.season}/${row.match_id}`;
    }
    if (
      filters.competition &&
      (filters.competition === row.tournament_id || filters.competition === row.competition_id)
    ) {
      return `/cricket/${filters.competition}/${row.season}/${row.match_id}`;
    }
    return `/cricket/${row.competition_id}/${row.season}/${row.match_id}`;
  }
  const competition = filters.competition ?? row.competition_id;
  const season = filters.season ?? row.season;
  return `/soccer/${competition}/${season}/${row.match_id}`;
}
