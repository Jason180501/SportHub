"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { countText, pointsText, sessionLabel, text } from "@/lib/format";
import type { Row } from "@/lib/types";

const ORDER = ["qualifying", "sprint_qualifying", "sprint", "race"] as const;

export function F1Sessions({ rows }: { rows: Row[] }) {
  const groups = ORDER.filter((session) => rows.some((row) => row.session === session)).map(
    (session) => ({
      session,
      rows: rows.filter((row) => row.session === session),
    }),
  );
  if (groups.length === 0) return null;
  const qualifying = (session: string) =>
    session === "qualifying" || session === "sprint_qualifying";

  return (
    <Tabs defaultValue={groups[0]?.session}>
      <TabsList>
        {groups.map((group) => (
          <TabsTrigger key={group.session} value={group.session}>
            {sessionLabel(group.session)}
          </TabsTrigger>
        ))}
      </TabsList>
      {groups.map((group) => (
        <TabsContent key={group.session} value={group.session}>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {(qualifying(group.session)
                    ? ["Pos", "Driver", "Constructor", segment(group.session, 1), segment(group.session, 2), segment(group.session, 3)]
                    : ["Pos", "Driver", "Constructor", "Laps", "Time or gap", "Grid", "Points", "Status", "Pit stops", "Laps led", "Positions gained"]
                  ).map((header, index) => (
                    <TableHead key={header} className={index === 1 || index === 2 || header === "Status" ? "text-left" : "text-right"}>
                      {header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.rows.map((row) =>
                  qualifying(group.session) ? (
                    <TableRow key={String(row.result_id)}>
                      <Position row={row} qualifying />
                      <Driver row={row} />
                      <TableCell>{text(row.constructor_name)}</TableCell>
                      <Time value={row.q1_time} />
                      <Time value={row.q2_time} />
                      <Time value={row.q3_time} />
                    </TableRow>
                  ) : (
                    <TableRow key={String(row.result_id)}>
                      <Position row={row} />
                      <Driver row={row} />
                      <TableCell>{text(row.constructor_name)}</TableCell>
                      <TableCell className="text-right tabular-nums">{countText(row.laps)}</TableCell>
                      <TableCell className="text-right tabular-nums">{text(row.time_or_gap)}</TableCell>
                      <TableCell className="text-right tabular-nums">{countText(row.grid)}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-[var(--sport)]">
                        {pointsText(row.points)}
                      </TableCell>
                      <TableCell>{text(row.status)}</TableCell>
                      <TableCell className="text-right tabular-nums">{countText(row.pit_stop_count)}</TableCell>
                      <TableCell className="text-right tabular-nums">{countText(row.laps_led)}</TableCell>
                      <TableCell className="text-right tabular-nums">{countText(row.positions_gained)}</TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}

function segment(session: string, index: number): string {
  return session === "sprint_qualifying" ? `SQ${index}` : `Q${index}`;
}

function Position({ row, qualifying }: { row: Row; qualifying?: boolean }) {
  const value = qualifying ? row.qualifying_position : row.finish_position;
  return (
    <TableCell className="text-right font-semibold tabular-nums text-[var(--sport)]">
      {countText(value)}
    </TableCell>
  );
}

function Driver({ row }: { row: Row }) {
  return (
    <TableCell>
      {text(row.driver_name)}
      {row.fastest_lap === true ? (
        <span className="ml-2 text-xs text-muted-foreground">FL</span>
      ) : null}
    </TableCell>
  );
}

function Time({ value }: { value: Row[string] }) {
  return <TableCell className="text-right tabular-nums">{text(value)}</TableCell>;
}
