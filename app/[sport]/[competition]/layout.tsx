import { notFound } from "next/navigation";
import { competitionById, isSport } from "@/data/catalog";

export default async function CompetitionLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ sport: string; competition: string }>;
}) {
  const { sport, competition } = await params;
  if (!isSport(sport)) notFound();
  const entry = competitionById(competition);
  if (!entry || entry.sport !== sport) notFound();
  return children;
}
