import { isSport } from "@/data/catalog";
import { toJson } from "@/lib/csv";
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
  return new Response(toJson(filtered, browseFields(sport)), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filteredFilename(sport, filters, "json")}"`,
    },
  });
}
