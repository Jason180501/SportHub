import { notFound } from "next/navigation";
import { isSport } from "@/data/catalog";
import { seasonIsOpen } from "@/lib/query";

export default async function SeasonLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ sport: string; competition: string; season: string }>;
}) {
  const { sport, competition, season } = await params;
  if (!isSport(sport) || !seasonIsOpen(sport, competition, season)) notFound();
  return children;
}
