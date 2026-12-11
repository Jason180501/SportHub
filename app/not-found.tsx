import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-16 md:px-6">
      <h1 className="text-2xl font-semibold">This page is not in the archive.</h1>
      <p className="mt-4">
        <Link href="/" className="underline">
          Back to Pitchbook
        </Link>
      </p>
    </main>
  );
}
