import Link from "next/link";

export function SeasonChips({
  sport,
  competition,
  season,
  seasons,
}: {
  sport: string;
  competition: string;
  season: string;
  seasons: string[];
}) {
  return (
    <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="navigation" aria-label="Seasons">
      {seasons.map((key) => {
        const current = key === season;
        return (
          <Link
            key={key}
            href={`/${sport}/${competition}/${key}`}
            aria-current={current ? "true" : undefined}
            className={
              current
                ? "shrink-0 rounded-full bg-[var(--sport-fill)] px-3 py-1 text-sm font-semibold text-[var(--sport-on-fill)]"
                : "shrink-0 rounded-full border border-border px-3 py-1 text-sm text-muted-foreground"
            }
          >
            {key}
          </Link>
        );
      })}
    </div>
  );
}
