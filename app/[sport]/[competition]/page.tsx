import { notFound, redirect } from "next/navigation";
import { competitionById, isSport } from "@/data/catalog";
import { latestManifestSeason } from "@/lib/store";

export default async function LatestSeasonPage({
  params,
}: {
  params: Promise<{ sport: string; competition: string }>;
}) {
  const { sport, competition } = await params;
  if (!isSport(sport)) notFound();
  const entry = competitionById(competition);
  if (!entry || entry.sport !== sport) notFound();
  const season = latestManifestSeason(sport, competition);
  if (!season) notFound();
  redirect(`/${sport}/${competition}/${season}`);
}
