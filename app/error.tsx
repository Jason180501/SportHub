"use client";

import { Button } from "@/components/ui/button";

export default function Error({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-16 md:px-6">
      <h1 className="text-2xl font-semibold">This dataset did not load.</h1>
      <Button className="mt-4" onClick={() => retry()}>
        Try again
      </Button>
    </main>
  );
}
