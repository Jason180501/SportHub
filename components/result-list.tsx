import Link from "next/link";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type ResultColumn<T> = {
  header: string;
  align?: "left" | "right";
  link?: boolean;
  cell: (item: T) => React.ReactNode;
};

export function ResultList<T>({
  caption,
  columns,
  items,
  href,
  rowKey,
}: {
  caption: string;
  columns: ResultColumn<T>[];
  items: T[];
  href: (item: T) => string;
  rowKey: (item: T) => string;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <Table>
          <TableCaption className="caption-top mb-2 text-left">{caption}</TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => (
                <TableHead
                  key={column.header}
                  className={column.align === "right" ? "text-right" : "text-left"}
                >
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={rowKey(item)} className="hover:bg-white/[0.04]">
                {columns.map((column) => (
                  <TableCell
                    key={column.header}
                    className={column.align === "right" ? "text-right" : "text-left"}
                  >
                    {column.link ? (
                      <Link href={href(item)} className="text-[var(--sport)]">
                        {column.cell(item)}
                      </Link>
                    ) : (
                      column.cell(item)
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="md:hidden">
        <p className="mb-2 text-sm text-muted-foreground">{caption}</p>
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={rowKey(item)}>
              <Link
                href={href(item)}
                className="block border border-border bg-card px-3 py-3 text-foreground"
              >
                <dl className="space-y-1">
                  {columns.map((column) => (
                    <div
                      key={column.header}
                      className="flex items-baseline justify-between gap-3"
                    >
                      <dt className="text-xs text-muted-foreground">{column.header}</dt>
                      <dd className="text-right">{column.cell(item)}</dd>
                    </div>
                  ))}
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
