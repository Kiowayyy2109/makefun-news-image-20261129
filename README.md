# The World in One Page — 29 November 2026

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/Kiowayyy2109/makefun-news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/Kiowayyy2109/makefun-news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

A one-page newspaper summing up the world news of Sunday, 29 November 2026: Taiwan votes the nuclear option back — the KMT holds Taipei as Chiang Wan-an beats Puma Shen 53.8% to 45.6%, the DPP wins 9 of 22 races, and the referendum passes 62% (7.43M yes to 4.56M no), ending the nuclear-free homeland — plus Spain's snap general election, a school blast in Afghanistan's Kunar province, a record drone night over Ukraine, tankers hit by mines near Hormuz, airstrikes in Myanmar, and the Davis Cup, a Los Angeles quake, the Cloud One breach and the markets in the ticker.

Drawn entirely in code by `main.ts` (Node 22 standard library only — a hand-made 5×7 bitmap font, shape primitives, a supersampled canvas, and its own PNG encoder). No network, no fonts, no image libraries, no stored picture: the program draws the front page from scratch on every run.

Bounty: https://make.fun/c/news-image-20261129

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/entry.png` (1024×1024, about 22 KB, deterministic — two runs produce byte-identical output, sha256 printed on stderr).
