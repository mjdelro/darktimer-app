# darkTimer design direction

Reading this as: a single-purpose darkroom tool for film photographers, styled like a 1970s home-video deck with an amber vacuum-fluorescent display. Dial: ENERGY 2 / RHYTHM 1 / MOTION 2.

- Color: near-black and layered charcoal dominate the chassis. Amber marks active numeric data, red marks decisive actions and active mute state, and the green VFD canister is the single cool-color instrument graphic.
- Contrast: body paper (`#e6e6e1`) and muted labels (`#b5b4ae`) are kept bright enough to read cleanly in dim darkroom lighting.
- Layout: setup works like a VCR front panel with the live process chain beside it; timing mode strips the screen down to stage tabs, progress track, clock, current instruction, tank monitor, and transport keys.
- Header: displays the icon, wordmark, and version badge once; the setup screen uses a short typographic heading instead of repeating the logo.
- VFD treatment: DSEG7 Classic supplies segmented timer, stage, and time-entry numerals with `tabular-nums` alignment; amber glow stays restricted to key numeric readouts.
- Texture: fine horizontal lines appear only inside display glass to suggest VFD scan structure; the surrounding chassis stays matte.
- Controls: recessed VCR switches handle binary options (`B/W`/`C41`, `YES`/`NO`, `AGIT`/`STAND`, `PORT`/`LAND`, `°F`/`°C`).
- Mixing box: a smoked display panel separates calculated developer and water volumes from form controls so you can verify the mix at a glance.
- Recipe metadata: format, EI, temperature, time, confidence, source link, and agitation stay visible so catalog times never hide their assumptions.
- Sound: the mute toggle shows active speaker waves when unmuted and a crossed speaker when muted, controlling 10-second ticks, agitation dings, and step-completion chimes.
- Tank display: the green VFD canister sits inside a recessed CRT monitor. It rotates around its exact center from -45° to +45° only during active agitation, returns upright during rest, and stops completely under `prefers-reduced-motion: reduce`.
- Keyboard and touch: tap targets meet 44px minimum on mobile; `Space` pauses/resumes or starts the next pour step during timing when focus is outside form controls.
- Data trust: source notes, loading status, error recovery, and safety warnings use the same restrained equipment-panel styling as the process controls.
- Start control: saturated red with a stacked bevel shadow makes Start Development Timer the single commit action on setup.
