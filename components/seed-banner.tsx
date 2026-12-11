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
      Sample seed. This is not the full history.
    </p>
  );
}
