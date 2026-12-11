import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export function EmptyState({
  sentence,
  clearHref,
}: {
  sentence: string;
  clearHref?: string;
}) {
  return (
    <div className="border border-border bg-card px-4 py-8">
      <h2 className="text-lg font-semibold">No matches</h2>
      <p className="mt-1 text-sm text-[#71717A]">{sentence}</p>
      {clearHref ? (
        <Link href={clearHref} className={`${buttonVariants({ variant: "outline" })} mt-4`}>
          Clear filters
        </Link>
      ) : null}
    </div>
  );
}
