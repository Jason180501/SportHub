import { notFound } from "next/navigation";
import { isSport } from "@/data/catalog";

export default async function SportLayout({
  children,
  params,
}: LayoutProps<"/[sport]">) {
  const { sport } = await params;
  if (!isSport(sport)) notFound();
  return (
    <div data-sport={sport} className="flex-1">
      {children}
    </div>
  );
}
