import { manifest } from "@/lib/store";

export function SeedBanner() {
  if (manifest.mode === "full") {
    return (
      <p className="mb-4 text-sm text-muted-foreground">
        Archive through the seasons listed in the manifest.
      </p>
    );
  }
  return (
    <p className="mb-4 border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
      The five domestic leagues list played matches from 2015-16. Other competitions are still a sample. A stat the source did not record is an em dash.
    </p>
  );
}
