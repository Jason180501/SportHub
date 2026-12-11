#!/usr/bin/env python3
"""Fill the five domestic leagues in data/seed/soccer_matches.json.

Premier League rows come from the public match feed the league site uses.
The other four leagues come from football-data.co.uk result files, which
publish scores, fouls, and cards, and not possession or formations.
Raw responses stay in /tmp and are not written into the repository.
"""

from __future__ import annotations

import csv
import io
import json
import re
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "data" / "seed" / "soccer_matches.json"
MANIFEST = ROOT / "data" / "manifest.json"
CACHE = Path("/tmp/pitchbook-pl")
CACHE.mkdir(parents=True, exist_ok=True)

LEAGUE_IDS = {
    "premier-league",
    "la-liga",
    "bundesliga",
    "serie-a",
    "ligue-1",
}

FIELDS = [
    "match_id",
    "date",
    "competition_id",
    "competition",
    "season",
    "home_team_id",
    "home_team",
    "away_team_id",
    "away_team",
    "result",
    "decided_by",
    "home_goals",
    "away_goals",
    "home_goals_regulation",
    "away_goals_regulation",
    "home_shootout",
    "away_shootout",
    "goal_difference",
    "signed_goal_difference",
    "possession",
    "possession_home",
    "possession_away",
    "yellow_cards",
    "yellow_cards_home",
    "yellow_cards_away",
    "red_cards",
    "red_cards_home",
    "red_cards_away",
    "fouls",
    "fouls_home",
    "fouls_away",
    "offsides",
    "offsides_home",
    "offsides_away",
    "tackles",
    "tackles_home",
    "tackles_away",
    "interceptions",
    "interceptions_home",
    "interceptions_away",
    "motm",
    "home_manager",
    "away_manager",
    "home_formation",
    "away_formation",
    "venue",
    "venue_name",
    "venue_city",
    "venue_country",
    "neutral_venue",
    "attendance",
    "status",
    "round_code",
    "round",
    "matchday_number",
    "group",
    "nations_league_league",
    "kickoff_utc",
    "source_match_id",
]

NAMES = {
    "Man United": "Manchester United",
    "Man City": "Manchester City",
    "Spurs": "Tottenham Hotspur",
    "Tottenham": "Tottenham Hotspur",
    "Nott'm Forest": "Nottingham Forest",
    "Nott'ham Forest": "Nottingham Forest",
    "Leicester": "Leicester City",
    "Newcastle": "Newcastle United",
    "West Ham": "West Ham United",
    "West Brom": "West Bromwich Albion",
    "Wolves": "Wolverhampton Wanderers",
    "Brighton": "Brighton and Hove Albion",
    "Cardiff": "Cardiff City",
    "Huddersfield": "Huddersfield Town",
    "Swansea": "Swansea City",
    "Stoke": "Stoke City",
    "Norwich": "Norwich City",
    "Ipswich": "Ipswich Town",
    "Leeds": "Leeds United",
    "Sheffield Weds": "Sheffield Wednesday",
    "QPR": "Queens Park Rangers",
    "Hull": "Hull City",
    "Birmingham": "Birmingham City",
    "Blackburn": "Blackburn Rovers",
    "Wigan": "Wigan Athletic",
    "Bolton": "Bolton Wanderers",
    "Charlton": "Charlton Athletic",
    "Derby": "Derby County",
    "Bournemouth": "AFC Bournemouth",
    "Luton": "Luton Town",
    "Middlesbrough": "Middlesbrough",
    "Ath Madrid": "Atletico Madrid",
    "Ath Bilbao": "Athletic Club",
    "Espanol": "Espanyol",
    "Sp Gijon": "Sporting Gijon",
    "La Coruna": "Deportivo La Coruna",
    "Vallecano": "Rayo Vallecano",
    "Betis": "Real Betis",
    "Sociedad": "Real Sociedad",
    "Celta": "Celta Vigo",
    "Alaves": "Alaves",
    "Cadiz": "Cadiz",
    "Malaga": "Malaga",
    "Bayern Munich": "Bayern Munich",
    "Dortmund": "Borussia Dortmund",
    "Leverkusen": "Bayer Leverkusen",
    "Ein Frankfurt": "Eintracht Frankfurt",
    "Frankfurt": "Eintracht Frankfurt",
    "M'gladbach": "Borussia Monchengladbach",
    "Gladbach": "Borussia Monchengladbach",
    "RB Leipzig": "RB Leipzig",
    "Hoffenheim": "Hoffenheim",
    "Mainz": "Mainz",
    "Wolfsburg": "Wolfsburg",
    "Freiburg": "Freiburg",
    "Augsburg": "Augsburg",
    "Union Berlin": "Union Berlin",
    "Hertha": "Hertha Berlin",
    "Schalke 04": "Schalke 04",
    "FC Koln": "FC Cologne",
    "Koln": "FC Cologne",
    "Hamburg": "Hamburger SV",
    "Stuttgart": "VfB Stuttgart",
    "Werder Bremen": "Werder Bremen",
    "Paris SG": "Paris Saint-Germain",
    "Paris SG ": "Paris Saint-Germain",
    "Marseille": "Marseille",
    "Lyon": "Lyon",
    "Monaco": "Monaco",
    "St Etienne": "Saint-Etienne",
    "Saint-Etienne": "Saint-Etienne",
}

MONTHS = {
    "Jan": 1,
    "Feb": 2,
    "Mar": 3,
    "Apr": 4,
    "May": 5,
    "Jun": 6,
    "Jul": 7,
    "Aug": 8,
    "Sep": 9,
    "Oct": 10,
    "Nov": 11,
    "Dec": 12,
}

UA = {"User-Agent": "SportHub/0.1 (historical results archive)", "Accept": "application/json"}
PL_HEADERS = {
    **UA,
    "Origin": "https://www.premierleague.com",
    "Referer": "https://www.premierleague.com/",
}


def slug(name: str) -> str:
    text = name.lower().replace("&", " and ")
    text = text.replace("'", "")
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text


def tidy(name: str) -> str:
    return NAMES.get(name.strip(), name.strip())


def blank_row() -> dict:
    return {field: None for field in FIELDS}


def finish_score(row: dict) -> None:
    home = row["home_goals"]
    away = row["away_goals"]
    row["goal_difference"] = abs(home - away)
    row["signed_goal_difference"] = home - away
    if home > away:
        row["result"] = "home_win"
    elif home < away:
        row["result"] = "away_win"
    else:
        row["result"] = "draw"


def match_id(row: dict) -> str:
    stamp = row["date"].replace("-", "")
    return (
        f"soc_{row['competition_id']}_{row['season']}_{stamp}_"
        f"{row['home_team_id']}_{row['away_team_id']}"
    )


def get_json(url: str, headers: dict, timeout: int = 40) -> dict:
    last: Exception | None = None
    for attempt in range(4):
        try:
            request = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except Exception as error:  # noqa: BLE001
            last = error
            time.sleep(0.4 * (attempt + 1))
    raise RuntimeError(f"{url} failed: {last}")


def get_text(url: str) -> str | None:
    request = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(request, timeout=40) as response:
            body = response.read().decode("latin1")
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return None
        raise
    if "FTHG" not in body.splitlines()[0]:
        return None
    return body


def formation_label(value) -> str | None:
    if value is None:
        return None
    digits = str(int(value))
    if not digits or any(part == "0" for part in digits):
        return None
    if sum(int(part) for part in digits) != 10:
        return None
    return "-".join(digits)


def stat_map(blob: dict) -> dict[str, float]:
    found: dict[str, float] = {}
    for row in blob.get("M", []):
        name = row.get("name")
        if name:
            found[name] = row.get("value")
    return found


def whole(value) -> int | None:
    if value is None:
        return None
    return int(round(float(value)))


def one_decimal(value) -> float | int | None:
    if value is None:
        return None
    number = round(float(value), 1)
    if number == int(number):
        return int(number)
    return number


def civil_date(label: str) -> str:
    # "Sat 8 Aug 2015, 12:45 BST"
    head = label.split(",")[0].split()
    day = int(head[-3])
    month = MONTHS[head[-2]]
    year = int(head[-1])
    return f"{year:04d}-{month:02d}-{day:02d}"


def season_key(label: str) -> str:
    # "2015/16"
    start, end = label.split("/")
    return f"{start}-{end}"


def counting_pair(home, away) -> tuple:
    if home is None and away is None:
        return None, None, None
    if home is None or away is None:
        return None, None, None
    return home + away, home, away


def pl_seasons() -> list[dict]:
    payload = get_json(
        "https://footballapi.pulselive.com/football/competitions/1/compseasons?page=0&pageSize=100",
        PL_HEADERS,
    )
    seasons = []
    for season in payload["content"]:
        label = season["label"]
        if label.startswith("English"):
            # "English Premier League Season 2026/2027"
            found = re.search(r"(20\d\d)/(20\d\d)", label)
            if not found:
                continue
            label = f"{found.group(1)}/{found.group(2)[-2:]}"
        start = int(label.split("/")[0])
        if start < 2015:
            continue
        seasons.append({"id": int(season["id"]), "label": label, "key": season_key(label)})
    seasons.sort(key=lambda item: item["key"])
    return seasons


def pl_fixtures(season_id: int) -> list[dict]:
    page = 0
    rows: list[dict] = []
    while True:
        url = (
            "https://footballapi.pulselive.com/football/fixtures"
            f"?compSeasons={season_id}&page={page}&pageSize=100"
        )
        payload = get_json(url, PL_HEADERS)
        rows.extend(payload["content"])
        info = payload["pageInfo"]
        page += 1
        if page >= info["numPages"]:
            break
    return rows


def pl_stats(fixture_id: int) -> dict | None:
    path = CACHE / f"{fixture_id}.json"
    if path.exists():
        return json.loads(path.read_text())
    url = f"https://footballapi.pulselive.com/football/stats/match/{fixture_id}"
    try:
        payload = get_json(url, PL_HEADERS)
    except RuntimeError:
        return None
    path.write_text(json.dumps(payload))
    return payload


def side_stats(team_blob: dict | None) -> dict:
    stats = stat_map(team_blob or {})
    yellow = whole(stats.get("total_yel_card"))
    red = whole(stats.get("total_red_card"))
    if red is None and yellow is not None:
        red = 0
    return {
        "possession": one_decimal(stats.get("possession_percentage")),
        "yellow": yellow,
        "red": red,
        "fouls": whole(stats.get("fk_foul_lost")),
        "offsides": whole(stats.get("total_offside")),
        "tackles": whole(stats.get("total_tackle")),
        "interceptions": whole(stats.get("interception_won", stats.get("interception"))),
        "formation": formation_label(stats.get("formation_used")),
    }


def premier_league() -> list[dict]:
    seasons = pl_seasons()
    fixtures: list[dict] = []
    for season in seasons:
        batch = [row for row in pl_fixtures(season["id"]) if row.get("status") == "C"]
        for row in batch:
            row["_season"] = season["key"]
        fixtures.extend(batch)
        print(f"premier league {season['key']}: {len(batch)} played", flush=True)

    stats_by_id: dict[int, dict | None] = {}
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(pl_stats, int(row["id"])): int(row["id"]) for row in fixtures}
        done = 0
        for future in as_completed(futures):
            fixture_id = futures[future]
            stats_by_id[fixture_id] = future.result()
            done += 1
            if done % 200 == 0:
                print(f"premier league stats {done}/{len(fixtures)}", flush=True)

    rows = []
    for fixture in fixtures:
        if fixture.get("extraTime") or fixture.get("shootout"):
            continue
        teams = fixture["teams"]
        if len(teams) != 2 or teams[0].get("score") is None or teams[1].get("score") is None:
            continue
        home = teams[0]["team"]
        away = teams[1]["team"]
        home_name = home.get("club", {}).get("name") or home["name"]
        away_name = away.get("club", {}).get("name") or away["name"]
        row = blank_row()
        row.update(
            {
                "date": civil_date(fixture["kickoff"]["label"]),
                "competition_id": "premier-league",
                "competition": "Premier League",
                "season": fixture["_season"],
                "home_team_id": slug(home_name),
                "home_team": home_name,
                "away_team_id": slug(away_name),
                "away_team": away_name,
                "decided_by": "regulation",
                "home_goals": int(teams[0]["score"]),
                "away_goals": int(teams[1]["score"]),
                "status": "played",
                "round_code": "matchday",
                "matchday_number": int(fixture["gameweek"]["gameweek"]),
                "neutral_venue": bool(fixture.get("neutralGround")),
                "venue_name": fixture.get("ground", {}).get("name"),
                "venue_city": fixture.get("ground", {}).get("city"),
                "venue_country": "England",
                "attendance": int(fixture["attendance"]) if fixture.get("attendance") is not None else None,
                "source_match_id": str(int(fixture["id"])),
            }
        )
        row["home_goals_regulation"] = row["home_goals"]
        row["away_goals_regulation"] = row["away_goals"]
        row["round"] = f"Matchday {row['matchday_number']}"
        if row["venue_name"] and row["venue_city"]:
            row["venue"] = f"{row['venue_name']}, {row['venue_city']}"
        elif row["venue_name"]:
            row["venue"] = row["venue_name"]
        millis = fixture.get("kickoff", {}).get("millis")
        if millis:
            instant = datetime.fromtimestamp(millis / 1000, timezone.utc)
            row["kickoff_utc"] = instant.strftime("%Y-%m-%dT%H:%M:%SZ")
        finish_score(row)
        payload = stats_by_id.get(int(fixture["id"])) or {}
        data = payload.get("data") or {}
        home_side = side_stats(data.get(str(int(home["id"]))))
        away_side = side_stats(data.get(str(int(away["id"]))))
        row["possession_home"] = home_side["possession"]
        row["possession_away"] = away_side["possession"]
        row["possession"] = home_side["possession"]
        row["home_formation"] = home_side["formation"]
        row["away_formation"] = away_side["formation"]
        for total_name, key in (
            ("yellow_cards", "yellow"),
            ("red_cards", "red"),
            ("fouls", "fouls"),
            ("offsides", "offsides"),
            ("tackles", "tackles"),
            ("interceptions", "interceptions"),
        ):
            total, home_value, away_value = counting_pair(home_side[key], away_side[key])
            row[total_name] = total
            row[f"{total_name}_home"] = home_value
            row[f"{total_name}_away"] = away_value
        row["match_id"] = match_id(row)
        rows.append(row)
    return rows


def parse_int(value: str | None) -> int | None:
    if value is None:
        return None
    text = value.strip()
    if text == "":
        return None
    return int(text)


def assign_matchdays(rows: list[dict]) -> None:
    rows.sort(key=lambda row: (row["date"], row["home_team_id"]))
    previous = None
    number = 0
    for row in rows:
        current = datetime.strptime(row["date"], "%Y-%m-%d").date()
        if previous is None or (current - previous).days > 3:
            number += 1
        previous = current
        row["matchday_number"] = number
        row["round"] = f"Matchday {number}"


def csv_leagues() -> list[dict]:
    leagues = [
        ("la-liga", "La Liga", "SP1", "Spain"),
        ("bundesliga", "Bundesliga", "D1", "Germany"),
        ("serie-a", "Serie A", "I1", "Italy"),
        ("ligue-1", "Ligue 1", "F1", "France"),
    ]
    codes = []
    for start in range(2015, 2027):
        codes.append(f"{str(start)[2:]}{str(start + 1)[2:]}")
    rows: list[dict] = []
    for competition_id, competition, division, country in leagues:
        per_season: dict[str, list[dict]] = {}
        for code in codes:
            url = f"https://www.football-data.co.uk/mmz4281/{code}/" + division + ".csv"
            body = get_text(url)
            if not body:
                print(f"{competition_id} {code}: no file", flush=True)
                continue
            reader = csv.DictReader(io.StringIO(body))
            season = f"20{code[:2]}-{code[2:]}"
            made = []
            for source in reader:
                home_goals = parse_int(source.get("FTHG"))
                away_goals = parse_int(source.get("FTAG"))
                if home_goals is None or away_goals is None or not source.get("Date"):
                    continue
                home_name = tidy(source["HomeTeam"])
                away_name = tidy(source["AwayTeam"])
                raw_date = source["Date"].strip()
                played = None
                for pattern in ("%d/%m/%Y", "%d/%m/%y"):
                    try:
                        played = datetime.strptime(raw_date, pattern)
                        break
                    except ValueError:
                        continue
                if played is None:
                    continue
                row = blank_row()
                row.update(
                    {
                        "date": played.strftime("%Y-%m-%d"),
                        "competition_id": competition_id,
                        "competition": competition,
                        "season": season,
                        "home_team_id": slug(home_name),
                        "home_team": home_name,
                        "away_team_id": slug(away_name),
                        "away_team": away_name,
                        "decided_by": "regulation",
                        "home_goals": home_goals,
                        "away_goals": away_goals,
                        "home_goals_regulation": home_goals,
                        "away_goals_regulation": away_goals,
                        "status": "played",
                        "round_code": "matchday",
                        "neutral_venue": False,
                        "venue_country": country,
                    }
                )
                finish_score(row)
                for total_name, home_key, away_key in (
                    ("yellow_cards", "HY", "AY"),
                    ("red_cards", "HR", "AR"),
                    ("fouls", "HF", "AF"),
                    ("offsides", "HO", "AO"),
                ):
                    total, home_value, away_value = counting_pair(
                        parse_int(source.get(home_key)),
                        parse_int(source.get(away_key)),
                    )
                    row[total_name] = total
                    row[f"{total_name}_home"] = home_value
                    row[f"{total_name}_away"] = away_value
                attendance = parse_int(source.get("Attendance"))
                row["attendance"] = attendance
                made.append(row)
            print(f"{competition_id} {season}: {len(made)}", flush=True)
            per_season[season] = made
        for season_rows in per_season.values():
            assign_matchdays(season_rows)
            for row in season_rows:
                row["match_id"] = match_id(row)
            rows.extend(season_rows)
    return rows


def disambiguate(rows: list[dict]) -> None:
    seen: dict[str, int] = {}
    for row in rows:
        base = row["match_id"]
        count = seen.get(base, 0) + 1
        seen[base] = count
        if count > 1:
            row["match_id"] = f"{base}_{count}"


def main() -> None:
    existing = json.loads(SEED.read_text())
    kept = [row for row in existing if row["competition_id"] not in LEAGUE_IDS]
    league_rows = premier_league() + csv_leagues()
    disambiguate(league_rows)
    combined = kept + league_rows
    combined.sort(key=lambda row: (row["competition_id"], row["season"], row["date"], row["match_id"]))
    SEED.write_text(json.dumps(combined, ensure_ascii=False, separators=(",", ":")))
    manifest = json.loads(MANIFEST.read_text())
    seasons: dict[str, set[str]] = {}
    for row in combined:
        seasons.setdefault(row["competition_id"], set()).add(row["season"])
    manifest["generated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    manifest["sports"]["soccer"]["competitions"] = {
        competition: sorted(values)
        for competition, values in sorted(seasons.items())
    }
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"wrote {len(league_rows)} league matches, kept {len(kept)} other soccer matches", flush=True)


if __name__ == "__main__":
    main()
