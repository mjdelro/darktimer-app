<p align="center">
  <img src="public/assets/images/darktimer-icon.png" alt="darkTimer film canister icon" width="76" align="middle" />&nbsp;&nbsp;
  <img src="public/assets/images/darktimer-logo.png" alt="darkTimer" height="48" align="middle" />
</p>

<p align="center">
  <a href="https://darktimer.app/"><img src="https://img.shields.io/badge/live-darktimer.app-f28444?style=flat-square" alt="Live site" /></a>
  <img src="https://img.shields.io/badge/SolidJS%20%2B%20Vite-2c4f7c?style=flat-square&logo=solid&logoColor=white" alt="SolidJS and Vite" />
  <img src="https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker ready" />
  <img src="https://img.shields.io/github/license/mjdelro/darktimer-app?style=flat-square&color=64748b" alt="Apache-2.0 license" />
</p>

---

darkTimer is a black-and-white film development timer built with SolidJS and Vite. It runs at [darktimer.app](https://darktimer.app/) or locally via Node or Docker.

Pick your film, developer, and tank size. darkTimer calculates mixing volumes, orders the chemical baths, and runs a chained timer with pour prompts, agitation cues, and optional audio tones from first pour to hang-dry.

## How the process flow is ordered

darkTimer sequences stages to match a standard small-tank black-and-white workflow:

1. **Presoak (optional, off by default):** Pre-wets the emulsion and removes strong water-soluble anti-halation dyes. It defaults to off because Ilford advises against presoaking its films (they include wetting agents) and Kodak does not require it for small-tank processing.
2. **Develop:** Converts exposed silver halides into metallic silver. Every catalog recipe pairs its time with the specific agitation preset assumed by that source, because changing agitation changes contrast and highlight density.
3. **Stop bath:** Halts development immediately and slows developer carryover into acid fixers. When using alkaline or near-neutral fixers (`TF-4`, `TF-5`) or staining developers, switch to `Water Rinse` or `None` instead of acid stop.
4. **Fixer:** Dissolves unexposed silver halides so negatives become light-safe. Defaults are set for fresh working-strength solutions (3:00 for Ilford Rapid Fixer 1+4, 4:00 for Kodak Rapid Fixer 1+3, TF-4 1+3, and TF-5 1+3, 8:00 for conventional Kodak Fixer Powder). T-grain films such as Kodak T-MAX often need longer (6:00 in TF-5).
5. **Hypo-clear (optional, off by default):** Helps clear residual thiosulfate from acid fixers so archival wash times drop to about 5 minutes. It is off by default because it is optional with Ilford's 5+10+20 inversion wash and unnecessary with TF-4 or TF-5.
6. **Wash:** Removes remaining fixer chemistry so negatives archive without yellowing or staining.
7. **Photo-Flo rinse (30s):** Lowers water surface tension so film dries evenly without water spots. Set it to 0 in Custom Wash to skip it.

For the detailed rationale behind every published development time, agitation preset, and excluded dataset, see [DATA_SOURCES.md](DATA_SOURCES.md).

## What the app handles

- Pre-populated searchable pickers for black-and-white films and developers, with a custom entry fallback for anything not in the verified catalog.
- Dilution volume math for `Stock`, `1+N`, `1:N`, and Kodak HC-110 letter dilutions (`A`, `B`, `E`, `H`).
- Custom inputs for stop bath, fixer, wash, and Photo-Flo durations, plus custom film speed (EI), format, and temperature (`°F` / `°C`).
- Chained timer with a progress bar, agitation markers, audio ticks/dongs, `Space` shortcut to pause/resume or pour-and-start, wake lock during active timing, and a landscape 3-zone layout for small horizontal screens.
- In-app draft GitHub issue builder for submitting personal darkroom tests or manufacturer publications.

## Safety

The manufacturer label and safety data sheet control. Verify times, temperatures, dilutions, and agitation before developing important film. Use protective equipment, ventilate your workspace, and follow local disposal rules. Read [SAFETY.md](SAFETY.md) before relying on the timer.

## Local development

```sh
npm install
npm run dev
```

## Test and build

```sh
npm test
npm run build
```

## Docker

```sh
docker compose up --build
```

Open <http://localhost:8080>.

## Licensing

- Project code, docs, and recipe catalog compilation: Apache-2.0 ([LICENSE](LICENSE))
- DSEG7 Classic font: SIL Open Font License 1.1 ([public/assets/fonts/DSEG-LICENSE.txt](public/assets/fonts/DSEG-LICENSE.txt))
- Third-party product names and references: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

Contributions must follow [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy

Recipe selections stay in the browser. darkTimer sets no cookies, runs no analytics, and sends no session data to a darkTimer server. Static hosting and external links still produce normal web requests. See [PRIVACY.md](PRIVACY.md).
