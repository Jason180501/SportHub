import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SeedBanner } from "@/components/seed-banner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  competitionsFor,
  isSport,
  sportById,
} from "@/data/catalog";
import { manifestSeasons } from "@/lib/store";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sport: string }>;
}): Promise<Metadata> {
  const { sport } = await params;
  if (!isSport(sport)) return {};
  return { title: sportById(sport)?.name ?? "Pitchbook" };
}

export default async function SportIndexPage({
  params,
}: {
  params: Promise<{ sport: string }>;
}) {
  const { sport } = await params;
  if (!isSport(sport)) notFound();
  const sportInfo = sportById(sport);
  const competitions = competitionsFor(sport);

  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-6 md:px-6">
      <SeedBanner />
      <h1 className="text-2xl font-semibold tracking-tight">{sportInfo?.name}</h1>
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{sportInfo?.scope}</p>
      <div className="mt-6 overflow-x-auto">
        <Table>
          <TableCaptionText sport={sportInfo?.name ?? "Sport"} />
          <TableHeader>
            <TableRow>
              <TableHead>Competition</TableHead>
              <TableHead>Kind</TableHead>
              <TableHead>Target window</TableHead>
              <TableHead>Seasons in the seed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {competitions.map((competition) => {
              const seasons = manifestSeasons(sport, competition.id);
              return (
                <TableRow key={competition.id}>
                  <TableCell>
                    {seasons.length > 0 ? (
                      <Link
                        href={`/${sport}/${competition.id}`}
                        className="text-[var(--sport)]"
                      >
                        {competition.name}
                      </Link>
                    ) : (
                      competition.name
                    )}
                  </TableCell>
                  <TableCell>{competition.kind}</TableCell>
                  <TableCell>{competition.targetWindow}</TableCell>
                  <TableCell className="tabular-nums">
                    {seasons.length > 0 ? seasons.join(", ") : "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}

function TableCaptionText({ sport }: { sport: string }) {
  return (
    <caption className="mb-2 caption-top text-left text-sm text-muted-foreground">
      {sport} competitions
    </caption>
  );
}
