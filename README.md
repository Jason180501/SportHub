# SportHub

The GitHub project is SportHub. The product is **Pitchbook**, a historical results archive for soccer, cricket, Formula 1, and tennis.

Pitchbook is a record of played matches. It is not a live scoreboard. This build ships a checked-in sample seed, not the full history from 2015. The pages say that while `data/manifest.json` has `"mode": "seed"`.

`DESIGN.md` is the product contract. The app follows it; that file is not a place to invent extra stats or competitions.

## Browse

Open a sport, then a competition. The competition link lands on the latest season in the seed. Filters stay in the query string. Download CSV or JSON for the filtered matches, or a zip of every table for one competition-season.

Null on screen is an em dash. A real zero is `0`. Shootout kicks are not added to the soccer score.

## Run locally

```bash
npm install
npm run dev
```

The dev server binds to `127.0.0.1:3847`. `npm run build` validates the seed first and fails if a row breaks the schema.

## Data

Seed files live in `data/seed/`. The five domestic soccer leagues contain every played match from 2015-16. Premier League rows include possession, cards, fouls, offsides, tackles, interceptions, and formations when the league feed recorded them. La Liga, Bundesliga, Serie A, and Ligue 1 rows include scores, fouls, and cards. Other competitions are still a sample. Competition ids and season rules live in `data/catalog.ts`. See `DATA_SOURCES.md`. Women’s cricket is out of this version. Countable soccer team stats are stored as home and away splits, with the unsuffixed name as the match total. Possession’s unsuffixed field is the home percentage.
