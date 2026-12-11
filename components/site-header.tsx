"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SPORTS, type SportId } from "@/data/catalog";

const ACCENT: Record<SportId, string> = {
  soccer: "#3B82F6",
  cricket: "#F97316",
  f1: "#EF4444",
  tennis: "#22C55E",
};

export function SiteHeader() {
  const pathname = usePathname();
  const active = pathname.split("/")[1];

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
        <Link href="/" className="flex items-baseline gap-2 text-foreground">
          <span className="text-base font-semibold tracking-tight">Pitchbook</span>
          <span className="text-[11px] tracking-[0.18em] text-muted-foreground">
            RESULTS
          </span>
        </Link>
        <nav className="flex gap-4 overflow-x-auto text-sm" aria-label="Sports">
          {SPORTS.map((sport) => {
            const current = active === sport.id;
            return (
              <Link
                key={sport.id}
                href={`/${sport.id}`}
                aria-current={current ? "page" : undefined}
                className="shrink-0"
                style={
                  current
                    ? { color: ACCENT[sport.id], fontWeight: 600 }
                    : undefined
                }
              >
                <span className={current ? undefined : "text-muted-foreground"}>
                  {sport.name}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
