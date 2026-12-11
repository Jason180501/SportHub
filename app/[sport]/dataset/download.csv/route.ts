import { isSport } from "@/data/catalog";
import { toCsv } from "@/lib/csv";
import { filteredFilename, readFilters } from "@/lib/filters";
import { browseFields, datasetRows } from "@/lib/query";

export async function GET(
  request: Request,
  context: { params: Promise<{ sport: string }> },
) {
  const { sport } = await context.params;
  if (!isSport(sport)) return new Response("Not found", { status: 404 });
  const filters = readFilters(new URL(request.url).searchParams);
  const { filtered } = datasetRows(sport, filters);
  return new Response(toCsv(filtered, browseFields(sport)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filteredFilename(sport, filters, "csv")}"`,
    },
  });
}
