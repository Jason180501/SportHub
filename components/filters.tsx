"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { sportFilters, type FilterDef, type Filters } from "@/lib/filters";
import type { SportId } from "@/data/catalog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type ScopeOption = { value: string; label: string };

export function Filters({
  sport,
  filters,
  competitions,
  seasons,
  showScope,
  showDate,
}: {
  sport: SportId;
  filters: Filters;
  competitions?: ScopeOption[];
  seasons?: ScopeOption[];
  showScope: boolean;
  showDate: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(filters.q);

  useEffect(() => {
    setQuery(filters.q);
  }, [filters.q]);

  useEffect(() => {
    if (query === filters.q) return;
    const handle = window.setTimeout(() => update("q", query || null), 200);
    return () => window.clearTimeout(handle);
  }, [query, filters.q]);

  function update(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    const search = next.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }

  const fields = sportFilters(sport);
  const controls = (
    <>
      {showScope && competitions ? (
        <Choice
          label="Competition"
          value={filters.competition}
          options={competitions}
          onChange={(value) => update("competition", value)}
        />
      ) : null}
      {showScope && seasons ? (
        <Choice
          label="Season"
          value={filters.season}
          options={seasons}
          onChange={(value) => update("season", value)}
        />
      ) : null}
      {fields.map((field) => (
        <Choice
          key={field.param}
          label={field.label}
          value={typeof filters[field.param] === "string" ? String(filters[field.param]) : undefined}
          options={field.options}
          onChange={(value) => update(field.param, value)}
        />
      ))}
      {showDate ? <DateMenu dir={filters.dir} onChange={(value) => update("dir", value)} /> : null}
    </>
  );

  return (
    <div className="mb-4 flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
      <Input
        value={query}
        placeholder="Search names"
        aria-label="Search names"
        className="w-full md:max-w-xs"
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="hidden flex-wrap items-center gap-2 md:flex">{controls}</div>
      <Sheet>
        <SheetTrigger
          render={<Button variant="outline" className="md:hidden" />}
        >
          Filters
        </SheetTrigger>
        <SheetContent side="bottom" className="bg-[#181B22]">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-3 px-4 pb-6">{controls}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value?: string;
  options: FilterDef["options"];
  onChange: (value: string | null) => void;
}) {
  return (
    <Select
      value={value ?? "all"}
      onValueChange={(next) => onChange(next == null ? null : String(next))}
    >
      <SelectTrigger aria-label={label} className="w-full md:w-fit">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Any {label.toLowerCase()}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DateMenu({
  dir,
  onChange,
}: {
  dir: "asc" | "desc";
  onChange: (value: string | null) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" />}
      >
        {dir === "desc" ? "Date descending" : "Date ascending"}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => onChange(null)}>
          Date ascending
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onChange("desc")}>
          Date descending
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
