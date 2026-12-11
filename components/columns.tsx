import { countText, displayDate, percentText, playerLabel, pointsText, resultLabel, sessionLabel, soccerScore, soccerScoreName, text } from "@/lib/format";
import type { ResultColumn } from "@/components/result-list";
import type { Row } from "@/lib/types";

const scoreClass = "font-semibold tabular-nums tracking-tight text-[var(--sport)]";

function statColumn(header: string, field: string): ResultColumn<Row> {
  return {
    header,
    align: "right",
    cell: (row) => <span className="tabular-nums">{countText(row[field])}</span>,
  };
}

export function soccerColumns(dataset: boolean): ResultColumn<Row>[] {
  const columns: ResultColumn<Row>[] = [
    {
      header: "Date",
      cell: (row) => displayDate(row.date),
    },
    {
      header: "Home",
      link: true,
      cell: (row) => text(row.home_team),
    },
    {
      header: "Score",
      align: "right",
      cell: (row) => (
        <span className={scoreClass} aria-label={soccerScoreName(row)}>
          {soccerScore(row)}
        </span>
      ),
    },
    {
      header: "Away",
      cell: (row) => text(row.away_team),
    },
    {
      header: "Result",
      cell: (row) => resultLabel(row.result),
    },
  ];
  if (dataset) {
    columns.push(
      statColumn("Goal difference", "goal_difference"),
      {
        header: "Possession",
        align: "right",
        cell: (row) => <span className="tabular-nums">{percentText(row.possession)}</span>,
      },
      statColumn("Yellow cards", "yellow_cards"),
      statColumn("Red cards", "red_cards"),
      statColumn("Fouls", "fouls"),
      statColumn("Offsides", "offsides"),
      statColumn("Tackles", "tackles"),
      statColumn("Interceptions", "interceptions"),
      { header: "Player of the match", cell: (row) => text(row.motm) },
      {
        header: "Formations",
        cell: (row) =>
          row.home_formation == null && row.away_formation == null
            ? text(null)
            : `${text(row.home_formation)} / ${text(row.away_formation)}`,
      },
      {
        header: "Managers",
        cell: (row) =>
          row.home_manager == null && row.away_manager == null
            ? text(null)
            : `${text(row.home_manager)} / ${text(row.away_manager)}`,
      },
    );
  }
  return columns;
}

export function cricketColumns(): ResultColumn<Row>[] {
  return [
    { header: "Start date", cell: (row) => displayDate(row.start_date) },
    {
      header: "Teams",
      link: true,
      cell: (row) => `${text(row.team_1)} vs ${text(row.team_2)}`,
    },
    { header: "Result", cell: (row) => text(row.result_text) },
    {
      header: "Format",
      cell: (row) =>
        row.format === "test" ? "Test" : row.format === "odi" ? "ODI" : row.format === "t20" ? "T20" : text(row.format),
    },
    { header: "Venue", cell: (row) => text(row.venue) },
  ];
}

export function f1Columns(): ResultColumn<Row>[] {
  return [
    { header: "Season", cell: (row) => text(row.season) },
    {
      header: "Round",
      align: "right",
      link: true,
      cell: (row) => <span className="tabular-nums">{countText(row.round)}</span>,
    },
    { header: "Grand Prix", cell: (row) => text(row.grand_prix) },
    { header: "Session", cell: (row) => sessionLabel(row.session) },
    {
      header: "Pos",
      align: "right",
      cell: (row) => (
        <span className={scoreClass}>
          {countText(
            typeof row.finish_position === "number" ? row.finish_position : row.qualifying_position,
          )}
        </span>
      ),
    },
    { header: "Driver", cell: (row) => text(row.driver_name) },
    { header: "Constructor", cell: (row) => text(row.constructor_name) },
    {
      header: "Points",
      align: "right",
      cell: (row) => <span className="tabular-nums">{pointsText(row.points)}</span>,
    },
  ];
}

export function tennisColumns(): ResultColumn<Row>[] {
  return [
    { header: "Date", cell: (row) => displayDate(row.match_date) },
    { header: "Tournament", cell: (row) => text(row.tournament) },
    { header: "Round", cell: (row) => text(row.round) },
    {
      header: "Players",
      link: true,
      cell: (row) =>
        `${playerLabel(row.player_1_name, row.player_1_seed)} d. ${playerLabel(row.player_2_name, row.player_2_seed)}`,
    },
    {
      header: "Score",
      align: "right",
      cell: (row) => <span className={scoreClass}>{text(row.score_text)}</span>,
    },
  ];
}

export function columnsFor(sport: string, dataset: boolean): ResultColumn<Row>[] {
  if (sport === "soccer") return soccerColumns(dataset);
  if (sport === "cricket") return cricketColumns();
  if (sport === "f1") return f1Columns();
  return tennisColumns();
}
