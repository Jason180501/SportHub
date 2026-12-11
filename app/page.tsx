import Link from "next/link";
import { SPORTS, type SportId } from "@/data/catalog";

const STRIPE: Record<SportId, string> = {
  soccer: "#3B82F6",
  cricket: "#F97316",
  f1: "#EF4444",
  tennis: "#22C55E",
};

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-8 md:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Pitchbook</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Played results for four sports, compiled so a season can be checked or pulled into a spreadsheet. This build is a checked-in sample of real matches, not the full history.
      </p>
      <div className="mt-8 divide-y divide-border border border-border">
        {SPORTS.map((sport) => (
          <article key={sport.id} className="bg-card">
            <div className="h-1" style={{ background: STRIPE[sport.id] }} />
            <div className="px-4 py-4">
              <h2 className="text-lg font-semibold">
                <Link href={`/${sport.id}`} style={{ color: STRIPE[sport.id] }}>
                  {sport.name}
                </Link>
              </h2>
              <p className="mt-1 text-sm">{sport.scope}</p>
              <p className="mt-1 text-sm text-muted-foreground">{sport.coverage}</p>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
