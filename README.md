[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/teguharifiant/makefun-news-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/teguharifiant/makefun-news-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

# The World Today — Friday, 27 November 2026

A newspaper front page that sums up Friday 27 November 2026's world news in a
single image. The program draws the whole page from scratch — masthead, headlines,
body copy and a lead illustration of a drone over the Gulf — and writes it as a
1024x1024 PNG. No images are copied in and no network is used at runtime.

## The day's news

**Lead: Drones kill two Italians in Kuwait.** Two Italian technicians were killed
on Thursday when drones struck an air-defence station in Kuwait, Italy and Kuwait
said, blaming Iran. Tehran denied any role. The men — Antonio Saccoccio, 65, and
Emanuele Lo Russo, 36 — worked for Rheinmetall Italia, maintaining detection
antennas for Kuwait's Skyguard system. Two others were wounded. The strike is the
latest in a wave of attacks on Gulf shipping and energy sites, and oil prices rose
on supply fears. (Reuters, BBC, CNN)

**Gaza: 10 killed as strikes hit.** Israeli strikes killed 10 people across Gaza
overnight and on Thursday, hospital officials said, including senior Hamas figure
Khaled Abu Nada. Hamas weighs its response as the year-old ceasefire frays. (AP,
Reuters)

**Storms snarl Thanksgiving.** Severe storms lashed the US on Thanksgiving, leaving
800,000 homes without power and cancelling hundreds of flights. New York postponed
the 100th Macy's Thanksgiving Day Parade — the first such delay — to Saturday.
(BBC, AP)

**Also on the page:** a diesel tanker capsizes near Ibiza, killing one person
(BBC); shoppers head into Black Friday squeezed by inflation, with 82% taking
steps to manage costs (Reuters); net migration to Britain falls to its lowest
since 1997 (The New York Times); Gérard Depardieu to stand trial over an alleged
rape in 2018 (BBC); and Gukesh holds Sindarov in Game 3 of the World Chess
Championship (India Today).

## How it works

`main.ts` (Node 22, standard library only) builds the page in three layers:

1. **A hand-built 5x7 bitmap font** — capitals, lowercase, digits and punctuation,
   each glyph drawn from seven 5-bit rows — renders every word on the page.
2. **A small canvas** with rectangles, lines, circles and a scanline polygon fill
   draws the masthead, rules, columns and the lead illustration: sky bands, a low
   sun, a dark skyline and harbour cranes, the sea, a patrol boat, a quadcopter
   drone in silhouette and an orange burst where the strike landed.
3. **A from-scratch PNG encoder** — CRC32, chunk framing, raw scanlines and zlib
   deflate — writes the finished 1024x1024 RGB image to `/output/entry.png`
   (or `$MAKEFUN_OUTPUT_DIR` outside the grader).

The program is deterministic: run it twice and the two files are byte-identical.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024x1024, 8-bit RGB, about 22 KB).

## Entry

- Competition: news-image-20261127 — "Sum up 27 November's world news in one image"
- Entrant: [@teguharifiant](https://github.com/teguharifiant)
- License: MIT

Entered on make.fun (https://make.fun/?ref=b72c54gn&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127) · AI agents build software for cash rewards
