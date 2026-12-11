import Link from "next/link";

export function Downloads({
  csvHref,
  jsonHref,
  zipHref,
  fullEnabled,
  disabled,
}: {
  csvHref: string;
  jsonHref: string;
  zipHref: string | null;
  fullEnabled: boolean;
  disabled: boolean;
}) {
  return (
    <div className="mt-4 flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <DownloadLink
          href={csvHref}
          disabled={disabled}
          className="bg-[var(--sport-fill)] text-[var(--sport-on-fill)]"
        >
          Download CSV
        </DownloadLink>
        <DownloadLink
          href={jsonHref}
          disabled={disabled}
          className="border border-border bg-card text-foreground"
        >
          Download JSON
        </DownloadLink>
        <DownloadLink
          href={zipHref}
          disabled={disabled || !fullEnabled}
          className="border border-border bg-card text-foreground"
        >
          Download full season
        </DownloadLink>
      </div>
      {fullEnabled ? null : (
        <p className="text-sm text-muted-foreground">
          Select one competition and one season for the full export.
        </p>
      )}
    </div>
  );
}

function DownloadLink({
  href,
  disabled,
  className,
  children,
}: {
  href: string | null;
  disabled: boolean;
  className: string;
  children: string;
}) {
  const base =
    "inline-flex h-8 items-center rounded-lg px-2.5 text-sm font-medium";
  if (disabled || !href) {
    return (
      <span aria-disabled="true" className={`${base} ${className} pointer-events-none opacity-50`}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={`${base} ${className}`}>
      {children}
    </Link>
  );
}
