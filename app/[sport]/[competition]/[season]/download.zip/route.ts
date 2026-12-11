import { isSport } from "@/data/catalog";
import { seasonZip } from "@/lib/archive";
import { seasonIsOpen } from "@/lib/query";

export async function GET(
  _request: Request,
  context: { params: Promise<{ sport: string; competition: string; season: string }> },
) {
  const { sport, competition, season } = await context.params;
  if (!isSport(sport) || !seasonIsOpen(sport, competition, season)) {
    return new Response("Not found", { status: 404 });
  }
  const bytes = seasonZip(sport, competition, season);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="pitchbook-${sport}-${competition}-${season}-full.zip"`,
    },
  });
}
