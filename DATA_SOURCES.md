# Data sources

Pitchbook’s checked-in seed is a small hand-checked transcription of public results. It is not a mirror of any upstream feed, and it is not a full backfill. Bulk files used while preparing the seed were read outside this repository and are not vendored here.

Licenses for those feeds were not cleared for redistribution. Do not copy a full football-data, Cricsheet, Jolpica, or slam-results dump into this repo until that check is recorded here.

| Sport | Intended upstream | What this repo stores instead |
| --- | --- | --- |
| Soccer | Premier League's public match feed for Premier League scores, possession, cards, fouls, offsides, tackles, interceptions, and formations. football-data.co.uk result files for La Liga, Bundesliga, Serie A, and Ligue 1 scores, fouls, and cards. | Every played match in those five leagues from 2015-16, in `data/seed/soccer_matches.json`. Stats the file does not publish stay null. The other soccer competitions are still one sample match each. Betting odds from football-data.co.uk are not stored. |
| Cricket | Cricsheet, men’s internationals and the IPL. | Match, innings, batting, and bowling rows. Deliveries were used only to compute those rows, then discarded. There is no ball table. |
| Formula 1 | Jolpica-F1, the maintained Ergast successor: race, qualifying, sprint, and sprint qualifying. | Driver-session rows for the 2015 Australian Grand Prix and the 2024 Chinese Grand Prix. No telemetry and no practice. |
| Tennis | Public slam main-draw files in the style of the Sackmann match files. | Five main-draw matches and their set rows. Those repositories are not copied into this repo. |

`data/manifest.json` is `mode: seed`. The pages say so. A later ingest can fill the same field names; it should not rename them.

Cricsheet has historically been published under a non-commercial Creative Commons license. Treat that as a reason to verify before any bulk copy, not as legal advice.
