import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true">
      <Input
        disabled
        placeholder="Search names"
        aria-label="Search names"
        className="mb-4 max-w-xs"
      />
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
