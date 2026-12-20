# Data sources and rationale

darkTimer ships a small local recipe catalog in `public/data/recipes.json`. Every recipe links to one source record, displays its confidence label (`manufacturer-published` or `community-reported`), and selects the agitation preset assumed by that source.

## Included sources

| Source ID | Publisher | Publication | Count | Use |
| --- | --- | --- | ---: | --- |
| `kodak-ed-bwf-2023-03` | Kodak | [Processing Black-and-White Films, ED-BWF, March 2023](https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/edbwf_0.pdf) | 12 | Small-tank times at 20°C (68°F) for T-MAX 100, T-MAX 400, and TRI-X 400 with Kodak agitation |
| `ilford-fp4-plus-tech` | Ilford Photo | [FP4 Plus Technical Information](https://www.ilfordphoto.com/amfile/file/download/file/1919/product/689/) | 11 | Small-tank times at 20°C (68°F) for Ilford FP4 Plus with Ilford agitation |
| `community-issue-1`, `community-issue-2` | Contributor (`mikey`) | GitHub submission issues #1 and #2 | 2 | Personal test logs for Fuji Neopan 100 Acros II in Rodinal 1+25 and 1+50 |

Source URLs and retrieval dates live alongside each record. Manufacturer PDFs are not copied into this repository.

## Why only 25 verified recipes?

The searchable film and developer pickers include 480 films and 342 developers so you can log custom recipes without typing from scratch. Only 25 combinations have verified times because we only include recipes with clear redistribution rights: manually transcribed manufacturer facts or explicit Apache-2.0 contributor submissions.

When you pick a film/developer pair without a verified recipe, darkTimer switches straight to Custom Recipe mode so you can enter your own dilution, EI, temperature, agitation, and time.

## Rationale for process times and presets

### Agitation presets

Development time cannot be separated from agitation frequency. More frequent inversion refreshes exhausted developer faster and raises contrast.

- **`kodak` (30s initial + 5s every 30s):** Matches Kodak small-tank recommendations used for ED-BWF times.
- **`ilford` (10s initial + 10s every minute, ~4 inversions):** Matches Ilford small-tank recommendations used for FP4 Plus technical sheet times.
- **`rodinal` (10s initial + 10s every minute):** Keeps grain crisp and avoids over-building highlights with Rodinal's high acutance formula.
- **`standard` (60s initial + 10s every minute):** Conservative general-purpose default when a source does not specify Kodak or Ilford intervals.
- **`stand` (60s initial, then undisturbed):** Supports compensating, low-agitation development where developer exhausts locally in highlights while shadows keep developing.

### Stop bath defaults

- **Ilford Ilfostop (1+19, 0:10):** Fast citric-acid stop bath matched to Ilford's technical guidance.
- **Kodak Indicator Stop Bath (1+63, 0:30):** Standard acetic-acid stop bath duration for small tanks.
- **Water rinse (1:00, two changes):** Recommended before alkaline or near-neutral fixers (`TF-4`, `TF-5`) so acid does not collapse the fixer buffer or cause unnecessary pH swings.
- **None (0:00):** Available for staining developers or rapid workflows that skip an acid stop.

### Fixer defaults

All preset fixing times assume fresh working-strength chemistry at about 20°C (68°F). Run a clip test (drop a scrap film leader into fixer, time until clear, then fix for twice that time) whenever fixer has been reused.

- **Ilford Rapid Fixer (1+4, 3:00):** Ammonium thiosulfate rapid fixer with Ilford's 4-inversions-per-minute cycle.
- **Kodak Rapid Fixer (1+3, 4:00):** Slightly longer default to account for film emulsion variance and Kodak's 30s/5s agitation.
- **TF-4 Alkaline Archival Fixer (1+3, 4:00):** Alkaline non-hardening rapid fixer; pair with a water rinse instead of acid stop.
- **TF-5 Archival Fixer (1+3, 4:00):** Near-neutral non-hardening rapid fixer from Photographers' Formulary (`03-0200`). Use 3 to 4 minutes for most traditional films and 6 minutes for T-MAX films to clear the magenta dye, per the [official 03-0200 instructions PDF](https://stores.photoformulary.com/content/03-0200.pdf).
- **Kodak Fixer Powder (Stock, 8:00):** Conventional sodium thiosulfate works slower than ammonium thiosulfate rapid fixers.

### Hypo-clear and wash defaults

- **Hypo-clear (default: off):** Speeds up thiosulfate removal after acid fixers. Skip it with TF-4 or TF-5, which wash clean without a separate wash aid.
- **Ilford archival wash (5 + 10 + 20 inversions, 3:00):** Water-efficient default for 35mm and 120 tanks using three complete fills.
- **Photo-Flo rinse (0:30, gentle soak):** Brief, gentle swirl avoids foam while breaking water tension for spot-free drying.

## Community reports

Original contributor test results may be added as `community-reported` recipes. Each source record uses `kind: "community-contribution"`, links to the public GitHub submission issue, records the contributor's chosen credit, and states the Apache-2.0 basis. Community reports are never relabeled as manufacturer data.

## Excluded sources

The live 35mm.org API and former bulk developer datasets remain disabled because their licensing terms do not grant redistribution rights. Massive Dev Chart film and developer lists are not imported for the same reason.

## Review procedure

For each proposed recipe, record the publisher, publication title, stable HTTPS URL, retrieval date, film, developer, dilution, temperature, time, format or EI limits, and agitation preset. For a community report, record the same processing facts plus contributor credit, issue submission date, and explicit permission to publish. Do not paste private Discord messages or private URLs into public issues.
