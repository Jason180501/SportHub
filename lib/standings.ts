import { tables } from "@/lib/store";
import type { Row } from "@/lib/types";

export type DriverStanding = {
  driverId: string;
  driverName: string;
  constructors: string[];
  points: number;
  wins: number;
  best: number | null;
  poles: number;
  fastestLaps: number;
  rank: number;
};

export type ConstructorStanding = {
  constructorId: string;
  constructorName: string;
  points: number;
  rank: number;
};

function scoringRows(season: string): Row[] {
  return tables.f1_session_results.filter(
    (row) =>
      row.season === season && (row.session === "race" || row.session === "sprint"),
  );
}

export function driverStandings(season: string): DriverStanding[] {
  const byDriver = new Map<string, DriverStanding>();
  for (const row of scoringRows(season)) {
    const id = String(row.driver_id);
    const current = byDriver.get(id) ?? {
      driverId: id,
      driverName: String(row.driver_name),
      constructors: [],
      points: 0,
      wins: 0,
      best: null,
      poles: 0,
      fastestLaps: 0,
      rank: 0,
    };
    current.points += Number(row.points);
    const constructorName = String(row.constructor_name);
    if (!current.constructors.includes(constructorName)) {
      current.constructors.push(constructorName);
    }
    if (row.session === "race" && row.finish_position === 1) current.wins += 1;
    if (
      row.session === "race" &&
      typeof row.finish_position === "number" &&
      (current.best === null || row.finish_position < current.best)
    ) {
      current.best = row.finish_position;
    }
    if (row.session === "race" && row.fastest_lap === true) current.fastestLaps += 1;
    byDriver.set(id, current);
  }
  for (const row of tables.f1_session_results) {
    if (row.season !== season) continue;
    if (row.qualifying_position === 1 && row.sets_race_grid === true) {
      const standing = byDriver.get(String(row.driver_id));
      if (standing) standing.poles += 1;
    }
  }
  const ranked = [...byDriver.values()].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    const bestA = a.best ?? 999;
    const bestB = b.best ?? 999;
    if (bestA !== bestB) return bestA - bestB;
    return a.driverName.localeCompare(b.driverName);
  });
  let rank = 0;
  let last: Pick<DriverStanding, "points" | "wins" | "best"> | undefined;
  ranked.forEach((standing, index) => {
    if (
      !last ||
      last.points !== standing.points ||
      last.wins !== standing.wins ||
      last.best !== standing.best
    ) {
      rank = index + 1;
      last = standing;
    }
    standing.rank = rank;
  });
  return ranked;
}

export function constructorStandings(season: string): ConstructorStanding[] {
  const byConstructor = new Map<string, ConstructorStanding>();
  for (const row of scoringRows(season)) {
    const id = String(row.constructor_id);
    const current = byConstructor.get(id) ?? {
      constructorId: id,
      constructorName: String(row.constructor_name),
      points: 0,
      rank: 0,
    };
    current.points += Number(row.points);
    byConstructor.set(id, current);
  }
  const ranked = [...byConstructor.values()].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return a.constructorName.localeCompare(b.constructorName);
  });
  ranked.forEach((standing, index) => {
    standing.rank = index + 1;
  });
  return ranked;
}
