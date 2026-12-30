import { createEffect, createMemo, createSignal, For, lazy, onCleanup, onMount, Show, Suspense } from "solid-js";
import { buildDeveloperList, buildFilmList, getRecipesForFilm, loadCustomCatalog, normalizeDeveloperName } from "./catalog.js";
import {
  AGITATION_PRESETS, agitationMarkersFor, buildProcessSteps, dilutionMixFor,
  FIXER_OPTIONS, FORMAT_NAMES, formatMixVolumes, formatTime, formatVolume, HYPO_CLEAR_OPTIONS, instructionFor,
  STOP_BATH_OPTIONS, temperatureFromCelsius, temperatureToCelsius, WASH_OPTIONS
} from "./process.js";
import { playDing, playStepComplete, playTick, unlockAudio } from "./audio.js";
import SearchCombobox from "./SearchCombobox.jsx";
import { version as APP_VERSION } from "../package.json";

const GuideModal = lazy(() => import("./GuideModal.jsx"));
const SubmitModal = lazy(() => import("./SubmitModal.jsx"));

const CUSTOM_FILM_KEY = "__custom_film__";
const CUSTOM_DEVELOPER_KEY = "__custom_developer__";
const CUSTOM_RECIPE_ID = "custom-recipe";
const DEFAULT_TITLE = "darkTimer: Black-and-White Film Development Timer";

const DEVELOPER_REFS = {
  "hc 110": { url: "https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/j24.pdf", label: "Reference: Kodak HC-110 datasheet (J-24)" },
  "d 76": { url: "https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/j78.pdf", label: "Reference: Kodak D-76 datasheet (J-78)" },
  "xtol": { url: "https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/j109.pdf", label: "Reference: Kodak XTOL datasheet (J-109)" },
  "rodinal": { url: "https://www.adox.de/adox-chemie/adox-filmentwickler/rodinal-adonal/", label: "Reference: ADOX Rodinal / Adonal guide" }
};

const nowMs = () => (typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now());

const CONFIDENCE_LABELS = {
  "manufacturer-published": "Manufacturer-published time",
  "community-reported": "Community-reported time"
};

const ICON_PATHS = {
  play: "M6 4.5v15l13-7.5-13-7.5Z",
  skip: "M4 5v14l9-7-9-7Zm10 0v14l6-4.7V19h2V5h-2v4.7L14 5Z",
  eject: "M12 5 4 15h16L12 5Zm-8 12v2h16v-2H4Z",
  soundOn: "M3 9v6h4l5 4V5L7 9H3Zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12ZM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54Z",
  soundOff: "M3 9v6h4l5 4V5L7 9H3Zm13.6 3 2.9 2.9-1.4 1.4L15.2 13.4l-2.9 2.9-1.4-1.4 2.9-2.9-2.9-2.9 1.4-1.4 2.9 2.9 2.9-2.9 1.4 1.4-2.9 2.9Z",
  kofi: "M18 8h1a3 3 0 0 1 0 6h-1v1a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V8a1 1 0 0 1 1-1h15v1Zm0 4h1a1 1 0 0 0 0-2h-1v2Zm-7.5 3.6c1.66-1.16 2.8-2.2 2.8-3.38a1.72 1.72 0 0 0-1.7-1.72c-.6 0-1.1.3-1.4.76-.3-.46-.8-.76-1.4-.76a1.72 1.72 0 0 0-1.7 1.72c0 1.18 1.14 2.22 2.8 3.38l.3.2.3-.2Z",
  github: "M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03a9.56 9.56 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"
};

const clampInt = (raw, min, max) => {
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

const speakDuration = (total) => {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return [m > 0 ? `${m} ${m === 1 ? "minute" : "minutes"}` : "", s > 0 || m === 0 ? `${s} ${s === 1 ? "second" : "seconds"}` : ""].filter(Boolean).join(" ");
};

const Icon = (props) => (
  <svg class={props.class || "vcr-icon"} viewBox="0 0 24 24" aria-hidden="true">
    <Show when={props.name === "pause"} fallback={<path d={ICON_PATHS[props.name]} />}>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </Show>
  </svg>
);

const VcrSwitch = (props) => (
  <button
    type="button"
    role="switch"
    aria-checked={props.checked}
    aria-label={props.ariaLabel}
    class={`vcr-switch ${props.variant || ""}`}
    classList={{ "is-on": props.checked }}
    onClick={props.onToggle}
  >
    <span class="vcr-switch-label" aria-hidden="true">{props.label}</span>
    <span class="vcr-switch-thumb" aria-hidden="true" />
  </button>
);

const DurationInput = (props) => {
  const mins = () => Math.floor(clampInt(props.seconds, 0, 7259) / 60);
  const secs = () => clampInt(props.seconds, 0, 7259) % 60;
  return (
    <div class="stage-time-field" role="group" aria-label={`${props.label} duration`}>
      <span class="stage-time-label">{props.displayLabel || "Time"}</span>
      <input
        type="number" min="0" max="120" value={mins()} aria-label={`${props.label} minutes`}
        onInput={(e) => props.onChange(clampInt(e.currentTarget.value, 0, 120) * 60 + secs())}
      />
      <span aria-hidden="true">:</span>
      <input
        type="number" min="0" max="59" value={secs()} aria-label={`${props.label} seconds`}
        onInput={(e) => props.onChange(mins() * 60 + clampInt(e.currentTarget.value, 0, 59))}
      />
    </div>
  );
};

const StageSelectCard = (props) => (
  <fieldset class="stage-card">
    <legend class="sr-only">Stage {props.stage}: {props.label}</legend>
    <div class="stage-row">
      <Show
        when={props.onHint}
        fallback={<label class="stage-label" for={props.id}><span class="stage-num">{props.stage}</span> {props.label}</label>}
      >
        <div class="stage-label-row">
          <label class="stage-label" for={props.id}><span class="stage-num">{props.stage}</span></label>
          <button class="stage-hint-button" type="button" onClick={props.onHint} title={`${props.label} guide & references`}>{props.label}</button>
        </div>
      </Show>
      <select id={props.id} aria-label={props.label} value={props.value} onChange={(e) => props.onChange(e.currentTarget.value)}>
        <For each={props.options}>{(o) => <option value={o.id}>{o.label}</option>}</For>
      </select>
    </div>
    {props.children}
  </fieldset>
);

export default function App() {
  const landscapeQuery = typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(orientation: landscape) and (max-height: 560px)")
    : null;

  const [screen, setScreen] = createSignal("setup");
  const [processType, setProcessType] = createSignal("bw");
  const [timerOrientation, setTimerOrientation] = createSignal(landscapeQuery?.matches ? "landscape" : "portrait");
  const [tempUnit, setTempUnit] = createSignal("fahrenheit");
  const [soundEnabled, setSoundEnabled] = createSignal(true);
  const [showSubmitModal, setShowSubmitModal] = createSignal(false);
  const [activeHint, setActiveHint] = createSignal(null);
  const [announcement, setAnnouncement] = createSignal("");

  const [catalogLoading, setCatalogLoading] = createSignal(true);
  const [catalogError, setCatalogError] = createSignal("");
  const [films, setFilms] = createSignal(buildFilmList([]));
  const [customByFilm, setCustomByFilm] = createSignal(new Map());

  // Process configuration
  const [presoakEnabled, setPresoakEnabled] = createSignal(false);
  const [presoakMode, setPresoakMode] = createSignal("agitated");
  const [presoakMinutes, setPresoakMinutes] = createSignal(1);
  const [selectedFilmKey, setSelectedFilmKey] = createSignal("");
  const [selectedDeveloperKey, setSelectedDeveloperKey] = createSignal("");
  const [selectedDilution, setSelectedDilution] = createSignal("");
  const [selectedRecipeId, setSelectedRecipeId] = createSignal("");
  const [customFilmName, setCustomFilmName] = createSignal("");
  const [customDeveloperName, setCustomDeveloperName] = createSignal("");
  const [customDilutionMode, setCustomDilutionMode] = createSignal("ratio");
  const [customDilutionParts, setCustomDilutionParts] = createSignal("");
  const [customDilutionOther, setCustomDilutionOther] = createSignal("");
  const [customEi, setCustomEi] = createSignal("400");
  const [customFormat, setCustomFormat] = createSignal("135");
  const [customTemperatureC, setCustomTemperatureC] = createSignal("20");
  const [customTempInput, setCustomTempInput] = createSignal("68");
  const [tankCapacity, setTankCapacity] = createSignal("500");
  const [devAgitation, setDevAgitation] = createSignal("standard");
  const [devMinutes, setDevMinutes] = createSignal(8);
  const [devSeconds, setDevSeconds] = createSignal(0);
  const [stopBathId, setStopBathId] = createSignal("ilfostop");
  const [customStopBathSeconds, setCustomStopBathSeconds] = createSignal(30);
  const [fixerId, setFixerId] = createSignal("ilford-rapid");
  const [customFixerSeconds, setCustomFixerSeconds] = createSignal(300);
  const [hypoClearId, setHypoClearId] = createSignal("none");
  const [washId, setWashId] = createSignal("ilford-archival");
  const [customWashSeconds, setCustomWashSeconds] = createSignal(600);
  const [customPhotoFloSeconds, setCustomPhotoFloSeconds] = createSignal(30);

  // Timer state
  const [activeSteps, setActiveSteps] = createSignal([]);
  const [stepIndex, setStepIndex] = createSignal(0);
  const [waitingForPour, setWaitingForPour] = createSignal(false);
  const [isPaused, setIsPaused] = createSignal(false);
  const [elapsedSeconds, setElapsedSeconds] = createSignal(0);
  const [skippedCount, setSkippedCount] = createSignal(0);

  let submitReturnTarget, timerHeadingRef, completeHeadingRef, startButtonRef;
  let startedAt = 0, pausedAt = 0, pausedTotal = 0;
  let lastTickBoundary = 0, lastRenderedElapsed = -1, lastAnnouncedPhase = "";
  let timerId = null, wakeLockSentinel = null, wakeLockPending = false;

  const announce = (msg) => { setAnnouncement(""); queueMicrotask(() => setAnnouncement(msg)); };
  const stopTicker = () => { if (timerId !== null) { clearInterval(timerId); timerId = null; } };

  async function releaseWakeLock() {
    if (!wakeLockSentinel) return;
    const s = wakeLockSentinel;
    wakeLockSentinel = null;
    try { await s.release(); } catch { /* already released */ }
  }

  async function requestWakeLock() {
    if (!navigator.wakeLock || wakeLockSentinel || wakeLockPending) return;
    wakeLockPending = true;
    try {
      const s = await navigator.wakeLock.request("screen");
      if (screen() === "timer" && !isPaused() && !waitingForPour()) {
        wakeLockSentinel = s;
        s.addEventListener("release", () => { if (wakeLockSentinel === s) wakeLockSentinel = null; });
      } else {
        await s.release();
      }
    } catch { /* unsupported or denied */ } finally {
      wakeLockPending = false;
    }
  }

  onMount(async () => {
    const onVis = () => {
      if (document.visibilityState === "visible" && screen() === "timer" && !isPaused() && !waitingForPour()) requestWakeLock();
    };
    const onKey = (e) => {
      if (screen() !== "timer" || e.code !== "Space" || isAnyModalOpen()) return;
      if (e.target?.closest?.("button, input, select, textarea, a")) return;
      e.preventDefault();
      if (waitingForPour()) runCurrentStepClock();
      else togglePause();
    };
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("keydown", onKey);
    onCleanup(() => {
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("keydown", onKey);
    });

    try {
      const { byFilm, filmEntries } = await loadCustomCatalog();
      setCustomByFilm(byFilm);
      setFilms(buildFilmList(filmEntries));
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "The recipe catalog could not be loaded.");
    } finally {
      setCatalogLoading(false);
    }
  });

  createEffect(() => {
    if (screen() === "timer" && !isPaused() && !waitingForPour()) requestWakeLock();
    else releaseWakeLock();
  });

  if (landscapeQuery) {
    const onOrient = (e) => setTimerOrientation(e.matches ? "landscape" : "portrait");
    landscapeQuery.addEventListener("change", onOrient);
    onCleanup(() => landscapeQuery.removeEventListener("change", onOrient));
  }

  onCleanup(() => { stopTicker(); releaseWakeLock(); });

  // Catalog memos
  const filmByKey = createMemo(() => new Map(films().map((f) => [f.key, f])));
  const allDevelopers = createMemo(() => buildDeveloperList(customByFilm()));
  const devByKey = createMemo(() => new Map(allDevelopers().map((d) => [d.key, d])));
  const isCustomFilm = createMemo(() => selectedFilmKey() === CUSTOM_FILM_KEY);
  const isCustomDev = createMemo(() => selectedDeveloperKey() === CUSTOM_DEVELOPER_KEY);
  const selectedFilm = createMemo(() => filmByKey().get(selectedFilmKey()) || null);
  const selectedDev = createMemo(() => devByKey().get(selectedDeveloperKey()) || null);
  const filmRecipes = createMemo(() => selectedFilm() ? getRecipesForFilm(selectedFilm(), customByFilm()) : []);

  const variants = createMemo(() => {
    const dev = selectedDev();
    if (!dev) return [];
    return filmRecipes()
      .filter((r) => r.normalizedDeveloper === dev.normalized)
      .sort((a, b) => a.dilution.localeCompare(b.dilution) || (a.ei || 0) - (b.ei || 0) || a.temperatureC - b.temperatureC || a.seconds - b.seconds);
  });

  const dilutions = createMemo(() => [...new Set(variants().map((r) => r.dilution))].sort());
  const hasFilmAndDev = createMemo(() => Boolean(selectedFilmKey() && selectedDeveloperKey()));
  const hasVerified = createMemo(() => variants().length > 0);
  const isCustomRecipe = createMemo(() => hasFilmAndDev() && (!hasVerified() || selectedRecipeId() === CUSTOM_RECIPE_ID));
  const selectedRecipe = createMemo(() => selectedRecipeId() === CUSTOM_RECIPE_ID ? null : variants().find((r) => String(r.id) === selectedRecipeId()) || null);

  const byRankThen = (fn) => (a, b) => (a.popularRank - b.popularRank) || fn(a).localeCompare(fn(b));
  const filmOptions = createMemo(() =>
    [...films()].sort(byRankThen((f) => f.fullName)).map((f) => ({
      key: f.key, label: f.fullName, meta: `ISO ${f.defaultIso}`, badge: f.hasVerifiedRecipes ? "Verified" : ""
    }))
  );

  const devOptions = createMemo(() => {
    const verifiedKeys = new Set(filmRecipes().map((r) => `dev:${r.normalizedDeveloper}`));
    const verified = [], others = [];
    for (const d of allDevelopers()) (verifiedKeys.has(d.key) ? verified : others).push(d);
    const sort = byRankThen((d) => d.name);
    return [
      ...verified.sort(sort).map((d) => ({ key: d.key, label: d.name, badge: "Verified" })),
      ...others.sort(sort).map((d) => ({ key: d.key, label: d.name }))
    ];
  });

  const resetCustomDilution = () => { setCustomDilutionMode("ratio"); setCustomDilutionParts(""); setCustomDilutionOther(""); };

  function applyDilutionToCustom(raw) {
    const val = String(raw || "").trim();
    if (!val) return resetCustomDilution();
    if (val.toLowerCase() === "stock") { setCustomDilutionMode("stock"); setCustomDilutionParts(""); setCustomDilutionOther(""); return; }
    const m = val.match(/^1\s*[+:]\s*(\d+(?:\.\d+)?)$/) || val.match(/\(\s*1\s*[+:]\s*(\d+(?:\.\d+)?)\s*\)$/);
    if (m) { setCustomDilutionMode("ratio"); setCustomDilutionParts(m[1]); setCustomDilutionOther(""); return; }
    setCustomDilutionMode("other"); setCustomDilutionParts(""); setCustomDilutionOther(val);
  }

  const resolvedCustomDilution = createMemo(() => {
    const mode = customDilutionMode();
    if (mode === "stock") return "Stock";
    if (mode === "ratio") {
      const raw = customDilutionParts().trim();
      const num = Number(raw);
      return raw && Number.isFinite(num) && num >= 0 ? (num === 0 ? "Stock" : `1+${raw}`) : "";
    }
    return customDilutionOther().trim();
  });

  function selectFilm(key, customName = "") {
    setSelectedFilmKey(key);
    setCustomFilmName(customName);
    setSelectedDeveloperKey("");
    setCustomDeveloperName("");
    setSelectedDilution("");
    setSelectedRecipeId("");
    resetCustomDilution();
    setCustomEi(customName ? "400" : String(filmByKey().get(key)?.defaultIso || 400));
  }

  function selectDeveloper(key, customName = "") {
    setSelectedDeveloperKey(key);
    setCustomDeveloperName(customName);
    setSelectedDilution("");
    setSelectedRecipeId("");
  }

  function handleVariantChange(id) {
    setSelectedRecipeId(id);
    if (id === CUSTOM_RECIPE_ID) {
      if (!resolvedCustomDilution() && selectedDilution()) applyDilutionToCustom(selectedDilution());
      return;
    }
    const rec = variants().find((r) => String(r.id) === id);
    if (rec) setSelectedDilution(rec.dilution);
  }

  function handleDilutionChange(dil) {
    setSelectedDilution(dil);
    if (!dil) { setSelectedRecipeId(""); return; }
    if (selectedRecipe()?.dilution === dil) return;
    const match = variants().find((r) => r.dilution === dil);
    setSelectedRecipeId(match ? String(match.id) : "");
  }

  createEffect(() => {
    if (!hasFilmAndDev()) return;
    const list = variants();
    if (list.length === 0 && selectedRecipeId() !== CUSTOM_RECIPE_ID) setSelectedRecipeId(CUSTOM_RECIPE_ID);
    else if (list.length === 1 && !selectedRecipeId()) {
      setSelectedRecipeId(String(list[0].id));
      setSelectedDilution(list[0].dilution);
    }
  });

  createEffect(() => {
    const rec = selectedRecipe();
    if (!rec) return;
    setSelectedDilution(rec.dilution);
    setDevMinutes(Math.floor(rec.seconds / 60));
    setDevSeconds(rec.seconds % 60);
    if (AGITATION_PRESETS[rec.agitation]) setDevAgitation(rec.agitation);
  });

  const resolvedFilmName = createMemo(() => isCustomFilm() ? customFilmName().trim() : (selectedFilm()?.fullName || ""));
  const resolvedDevName = createMemo(() => isCustomDev() ? customDeveloperName().trim() : (selectedDev()?.name || ""));
  const rawDevSeconds = createMemo(() => clampInt(devMinutes(), 0, 120) * 60 + clampInt(devSeconds(), 0, 59));
  const totalDevSeconds = createMemo(() => Math.max(1, rawDevSeconds()));

  let lastTempUnit = tempUnit();
  createEffect(() => {
    const unit = tempUnit();
    if (unit === lastTempUnit) return;
    lastTempUnit = unit;
    const tc = customTemperatureC();
    if (tc === "") { setCustomTempInput(""); return; }
    const v = temperatureFromCelsius(tc, unit);
    setCustomTempInput(v === null ? "" : formatVolume(v));
  });

  const tempLimits = createMemo(() => tempUnit() === "fahrenheit"
    ? { min: "32.2", max: "122", msg: "Enter a temperature above 32.1°F and no more than 122°F." }
    : { min: "0.1", max: "50", msg: "Enter a temperature above 0°C and no more than 50°C." });

  const devTimeError = createMemo(() => rawDevSeconds() <= 0 ? "Set a developer time greater than zero." : "");

  const customRecipeError = createMemo(() => {
    if (!isCustomRecipe()) return "";
    if (!resolvedFilmName()) return "Enter a custom film name.";
    if (!resolvedDevName()) return "Enter a custom developer name.";
    if (!resolvedCustomDilution()) {
      return customDilutionMode() === "ratio"
        ? "Enter the parts of water (e.g. 50 for 1+50, or switch to Stock)."
        : "Enter the custom developer dilution.";
    }
    const ei = Number(customEi());
    if (!Number.isInteger(ei) || ei <= 0) return "Enter a positive whole-number EI.";
    const tc = Number(customTemperatureC());
    if (!Number.isFinite(tc) || tc <= 0 || tc > 50) return tempLimits().msg;
    return "";
  });

  const effectiveRecipe = createMemo(() => isCustomRecipe() ? {
    id: CUSTOM_RECIPE_ID,
    film: resolvedFilmName(),
    developer: resolvedDevName(),
    dilution: resolvedCustomDilution(),
    seconds: totalDevSeconds(),
    temperatureC: Math.round(Number(customTemperatureC()) * 10) / 10,
    ei: Number(customEi()),
    format: customFormat(),
    agitation: devAgitation(),
    confidence: "custom",
    isCustom: true
  } : selectedRecipe());

  const formatTemp = (c) => `${formatVolume(temperatureFromCelsius(c, tempUnit()))}${tempUnit() === "fahrenheit" ? "°F" : "°C"}`;
  const formatRecipeOption = (r) =>
    `${r.dilution} · ${FORMAT_NAMES[r.format] || r.format || "Any format"} · ${r.ei ? `ISO ${r.ei}` : "Listed speed"} · ${formatTemp(r.temperatureC)} · ${formatTime(r.seconds)}`;

  const mixSummary = createMemo(() => {
    const rec = effectiveRecipe();
    const cap = Number(tankCapacity());
    const mix = dilutionMixFor(rec);
    if (!rec || !cap || !mix) return null;
    const reference = rec.isCustom ? null : (rec.sourceUrl ? { url: rec.sourceUrl, label: rec.sourceTitle ? `Reference: ${rec.sourceTitle}` : "Recipe reference" } : DEVELOPER_REFS[normalizeDeveloperName(rec.developer)] || null);
    const { developerText, waterText } = mix.stock ? { developerText: "0", waterText: "0" } : formatMixVolumes(cap, mix.developerParts, mix.waterParts);
    return {
      label: `Mix for ${cap} mL`,
      formula: mix.stock ? `${cap} mL stock developer (no water)` : `${developerText} mL developer + ${waterText} mL water`,
      note: mix.stock ? "Use working-strength stock solution." : `${mix.displayRatio || rec.dilution} working solution`,
      source: rec.sourceTitle ? `Source: ${rec.sourceTitle}` : "",
      metadata: `${rec.isCustom ? "Custom recipe" : (CONFIDENCE_LABELS[rec.confidence] || "Source status unknown")} · ${AGITATION_PRESETS[rec.agitation]?.label || "Agitation not specified"}`,
      reference
    };
  });

  const plannedSteps = createMemo(() => buildProcessSteps({
    presoakEnabled: presoakEnabled(),
    presoakMode: presoakMode(),
    presoakSeconds: clampInt(presoakMinutes(), 1, 60) * 60,
    filmName: effectiveRecipe()?.film || resolvedFilmName() || "Select film",
    developerName: effectiveRecipe()?.developer || resolvedDevName() || "Developer",
    dilution: effectiveRecipe()?.dilution || selectedDilution(),
    devSeconds: totalDevSeconds(),
    devAgitation: devAgitation(),
    stopBathId: stopBathId(),
    stopBathSeconds: Number(customStopBathSeconds()),
    fixerId: fixerId(),
    fixerSeconds: Number(customFixerSeconds()),
    hypoClearId: hypoClearId(),
    washId: washId(),
    washSeconds: Number(customWashSeconds()),
    photoFloSeconds: Number(customPhotoFloSeconds())
  }));

  const totalProcessSeconds = createMemo(() => plannedSteps().reduce((sum, s) => sum + s.seconds, 0));

  const customTimeError = createMemo(() => {
    if (stopBathId() === "custom" && Number(customStopBathSeconds()) <= 0) return "Set a custom stop bath time greater than zero.";
    if (fixerId() === "custom" && Number(customFixerSeconds()) <= 0) return "Set a custom fixer time greater than zero.";
    if (washId() === "custom" && Number(customWashSeconds()) <= 0) return "Set a custom wash time greater than zero.";
    return "";
  });

  const canStart = createMemo(() => Boolean(effectiveRecipe() && Number(tankCapacity()) > 0 && !customRecipeError() && !devTimeError() && !customTimeError()));
  const currentStep = createMemo(() => activeSteps()[stepIndex()] || null);
  const nextStep = createMemo(() => activeSteps()[stepIndex() + 1] || null);
  const remainingSeconds = createMemo(() => currentStep() ? Math.max(0, currentStep().seconds - elapsedSeconds()) : 0);
  const hasPhotoFlo = createMemo(() => activeSteps().some((s) => s.id === "photo-flo"));

  createEffect(() => {
    if (typeof document === "undefined") return;
    if (screen() === "timer" && currentStep()) {
      document.title = `${formatTime(remainingSeconds())} · ${currentStep().name} | darkTimer`;
    } else if (screen() === "complete") {
      document.title = `Complete | darkTimer`;
    } else {
      document.title = DEFAULT_TITLE;
    }
  });
  const stepProgressPct = createMemo(() => {
    const s = currentStep();
    return s && s.seconds > 0 ? Math.min(100, (elapsedSeconds() / s.seconds) * 100) : 0;
  });
  const agitationMarkers = createMemo(() => currentStep() ? agitationMarkersFor(currentStep().seconds, currentStep().agitation) : []);

  const currentInstruction = createMemo(() => {
    const step = currentStep();
    if (!step) return { phase: "rest", kicker: "", title: "", detail: "" };
    if (waitingForPour()) {
      return {
        phase: "rest",
        kicker: `Stage ${step.stage} ready · ${formatTime(step.seconds)}`,
        title: `Pour in ${step.name}`,
        detail: `${step.pourPrompt} Press Play (or Space) when the tank is full.`
      };
    }
    return instructionFor(elapsedSeconds(), step.agitation);
  });

  function advanceStep(prefix = "") {
    stopTicker();
    if (stepIndex() + 1 < activeSteps().length) {
      const next = activeSteps()[stepIndex() + 1];
      setStepIndex(stepIndex() + 1);
      setElapsedSeconds(0);
      setWaitingForPour(true);
      announce(`${prefix}Pour in ${next.name}.`);
      queueMicrotask(() => timerHeadingRef?.focus());
    } else {
      setScreen("complete");
      announce(`${prefix}Development process finished.`);
      queueMicrotask(() => completeHeadingRef?.focus());
    }
  }

  function startTicker() {
    stopTicker();
    timerId = window.setInterval(() => {
      const step = currentStep();
      if (!step) return;
      const elapsed = Math.max(0, Math.floor((nowMs() - startedAt - pausedTotal) / 1000));
      if (elapsed === lastRenderedElapsed) return;
      lastRenderedElapsed = elapsed;
      setElapsedSeconds(elapsed);

      const phase = instructionFor(elapsed, step.agitation).phase;
      if (elapsed < step.seconds && phase !== lastAnnouncedPhase) {
        lastAnnouncedPhase = phase;
        if (phase === "agitate") announce("Agitate now.");
        else if (phase === "rest") announce("Rest period.");
      }

      const boundary = Math.floor(elapsed / 10) * 10;
      if (boundary >= 10 && boundary > lastTickBoundary && elapsed < step.seconds) {
        lastTickBoundary = boundary;
        if (soundEnabled()) {
          const p = AGITATION_PRESETS[step.agitation] || AGITATION_PRESETS.standard;
          if (p.intervalSeconds > 0 && boundary >= p.initialSeconds && boundary % p.intervalSeconds === 0) playDing();
          else playTick();
        }
      }

      if (elapsed >= step.seconds) {
        if (soundEnabled()) playStepComplete();
        advanceStep(`${step.name} complete. `);
      }
    }, 250);
  }

  function runCurrentStepClock() {
    if (soundEnabled()) unlockAudio();
    setWaitingForPour(false);
    setIsPaused(false);
    setElapsedSeconds(0);
    startedAt = nowMs();
    pausedTotal = 0;
    lastTickBoundary = 0;
    lastRenderedElapsed = 0;
    const step = currentStep();
    if (step) {
      lastAnnouncedPhase = instructionFor(0, step.agitation).phase;
      announce(`${step.name} started, ${speakDuration(step.seconds)}.`);
    }
    startTicker();
  }

  function startProcess(e) {
    e.preventDefault();
    if (!canStart() || processType() === "c41") return;
    if (soundEnabled()) unlockAudio();
    setActiveSteps(plannedSteps());
    setStepIndex(0);
    setSkippedCount(0);
    setScreen("timer");
    window.scrollTo(0, 0);
    runCurrentStepClock();
    queueMicrotask(() => timerHeadingRef?.focus());
  }

  function togglePause() {
    if (waitingForPour()) return;
    if (isPaused()) {
      pausedTotal += nowMs() - pausedAt;
      setIsPaused(false);
      startTicker();
      announce("Process resumed.");
    } else {
      pausedAt = nowMs();
      setIsPaused(true);
      stopTicker();
      announce("Process paused.");
    }
  }

  const resetProcess = () => {
    stopTicker();
    setWaitingForPour(false);
    setIsPaused(false);
    setScreen("setup");
    queueMicrotask(() => startButtonRef?.focus());
  };

  const openSubmitModal = (e) => {
    if (!effectiveRecipe()) return;
    submitReturnTarget = e?.currentTarget;
    setShowSubmitModal(true);
  };

  const isAnyModalOpen = createMemo(() => Boolean(activeHint() || (showSubmitModal() && effectiveRecipe())));

  return (
    <>
      <div
        class="app-shell"
        classList={{ "is-timer-landscape": screen() === "timer" && timerOrientation() === "landscape" }}
        inert={isAnyModalOpen() || undefined}
      >
        <header class="site-header">
          <div class="header-brand">
            <a class="wordmark-button" href="https://darktimer.app/" aria-label="darkTimer">
              <img class="brand-icon" src="./assets/images/darktimer-icon.png" alt="" aria-hidden="true" width="512" height="512" />
              <img class="brand-wordmark" src="./assets/images/darktimer-logo.png" alt="darkTimer" width="1013" height="231" />
            </a>
            <span class="version-badge" aria-label={`Version ${APP_VERSION}`}>v{APP_VERSION}</span>
          </div>
          <div class="header-actions">
            <Show
              when={screen() === "setup"}
              fallback={
                <div class="header-toggle">
                  <span class="toggle-label" aria-hidden="true">ORIENTATION</span>
                  <VcrSwitch
                    checked={timerOrientation() === "landscape"}
                    ariaLabel="Use landscape timer layout"
                    variant="vcr-switch-orientation"
                    label={timerOrientation() === "landscape" ? "LAND" : "PORT"}
                    onToggle={() => setTimerOrientation(timerOrientation() === "landscape" ? "portrait" : "landscape")}
                  />
                </div>
              }
            >
              <div class="header-toggle">
                <span class="toggle-label" aria-hidden="true">PROCESS</span>
                <VcrSwitch
                  checked={processType() === "c41"}
                  ariaLabel="Use C-41 color process"
                  variant="vcr-switch-process"
                  label={processType() === "c41" ? "C41" : "B/W"}
                  onToggle={() => setProcessType(processType() === "bw" ? "c41" : "bw")}
                />
              </div>
            </Show>
          </div>
        </header>

        <main>
          <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement()}</p>

          <Show when={screen() === "setup"}>
            <section class="setup-screen">
              <div class="setup-copy">
                <h1 class="setup-title">B&amp;W Film Timer</h1>
                <p>Pick your film, developer, and tank size. darkTimer calculates mixing volumes and runs a timed checklist from first pour to hang-dry.</p>
                <details class="data-note">
                  <summary>About these times &amp; sources</summary>
                  <p>Verified times come from manufacturer publications and clearly labeled community reports. Always confirm with the linked source and chemistry label.</p>
                  <ul>
                    <li><a href="https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/edbwf_0.pdf" target="_blank" rel="noreferrer">Kodak ED-BWF (March 2023)</a></li>
                    <li><a href="https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/j24.pdf" target="_blank" rel="noreferrer">Kodak HC-110 (J-24)</a></li>
                    <li><a href="https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/j78.pdf" target="_blank" rel="noreferrer">Kodak D-76 (J-78)</a></li>
                    <li><a href="https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/j109.pdf" target="_blank" rel="noreferrer">Kodak XTOL (J-109)</a></li>
                    <li><a href="https://www.adox.de/adox-chemie/adox-filmentwickler/rodinal-adonal/" target="_blank" rel="noreferrer">ADOX Rodinal / Adonal guide</a></li>
                    <li><a href="https://www.ilfordphoto.com/amfile/file/download/file/1919/product/689/" target="_blank" rel="noreferrer">Ilford FP4 Plus technical info</a></li>
                  </ul>
                </details>
                <p class="safety-callout"><strong>Safety:</strong> Follow the product label and SDS first. Use PPE, ventilate your workspace, and follow local disposal rules.</p>
              </div>

              <div class="chain-preview">
                <div class="chain-preview-header">
                  <span>Process Chain ({plannedSteps().length} steps)</span>
                  <span>Total {formatTime(totalProcessSeconds())}</span>
                </div>
                <ol class="chain-list">
                  <For each={plannedSteps()}>
                    {(step) => (
                      <li class="chain-item">
                        <span class="chain-stage">{step.stage}</span>
                        <span class="chain-name"><strong>{step.name}</strong><span class="chain-sub">{step.subtitle}</span></span>
                        <span class="chain-time">{formatTime(step.seconds)}</span>
                      </li>
                    )}
                  </For>
                </ol>
              </div>

              <form class="process-panel" classList={{ "is-under-construction": processType() === "c41" }} onSubmit={startProcess}>
                <div class="process-panel-fields" inert={processType() === "c41" || undefined}>
                {/* 01 Presoak */}
                <fieldset class="stage-card">
                  <legend class="sr-only">Stage 01: Presoak</legend>
                  <div class="stage-row stage-row-presoak">
                    <div class="stage-label-row">
                      <span class="stage-label"><span class="stage-num">01</span></span>
                      <button class="stage-hint-button" type="button" onClick={() => setActiveHint("presoak")} title="Presoak guide & references">Presoak</button>
                    </div>
                    <div class="presoak-controls">
                      <VcrSwitch checked={presoakEnabled()} ariaLabel="Enable presoak" label={presoakEnabled() ? "YES" : "NO"} onToggle={() => setPresoakEnabled(!presoakEnabled())} />
                      <Show when={presoakEnabled()}>
                        <VcrSwitch
                          checked={presoakMode() === "stand"}
                          ariaLabel="Use stand presoak"
                          variant="vcr-switch-mode"
                          label={presoakMode() === "stand" ? "STAND" : "AGIT"}
                          onToggle={() => {
                            const next = presoakMode() === "stand" ? "agitated" : "stand";
                            setPresoakMode(next);
                            setPresoakMinutes(next === "stand" ? 15 : 1);
                          }}
                        />
                        <div class="presoak-duration">
                          <input id="presoakMin" type="number" min="1" max="60" value={presoakMinutes()} onInput={(e) => setPresoakMinutes(clampInt(e.currentTarget.value, 1, 60))} aria-label="Presoak duration in minutes" />
                          <label for="presoakMin">min</label>
                        </div>
                      </Show>
                    </div>
                  </div>
                </fieldset>

                {/* 02 Film */}
                <fieldset class="stage-card">
                  <legend class="sr-only">Stage 02: Film</legend>
                  <div class="stage-row">
                    <label class="stage-label" for="filmSelect"><span class="stage-num">02</span> Film</label>
                    <SearchCombobox
                      id="filmSelect"
                      placeholder={`Search ${films().length} B&W films…`}
                      listboxLabel="Black and white films"
                      clearLabel="Clear film"
                      options={filmOptions()}
                      selectedKey={selectedFilmKey()}
                      selectedLabel={resolvedFilmName()}
                      allowCustom
                      onSelect={(k) => selectFilm(k)}
                      onSelectCustom={(name) => selectFilm(CUSTOM_FILM_KEY, name)}
                      onClear={() => selectFilm("")}
                    />
                  </div>
                  <Show when={catalogLoading()}>
                    <p class="catalog-status" role="status">Loading verified recipes in the background. You can pick any film right away.</p>
                  </Show>
                  <Show when={catalogError()}>
                    <p class="catalog-error" role="alert">Could not load verified recipes. Custom Recipe still works. {catalogError()} <button type="button" onClick={() => location.reload()}>Reload</button></p>
                  </Show>
                </fieldset>

                {/* 03 Developer */}
                <fieldset class="stage-card">
                  <legend class="sr-only">Stage 03: Developer</legend>
                  <div class="stage-row">
                    <label class="stage-label" for="devSelect"><span class="stage-num">03</span> Developer</label>
                    <SearchCombobox
                      id="devSelect"
                      placeholder={selectedFilmKey() ? `Search ${allDevelopers().length} B&W developers…` : "Select a film first"}
                      listboxLabel="Black and white developers"
                      clearLabel="Clear developer"
                      options={devOptions()}
                      selectedKey={selectedDeveloperKey()}
                      selectedLabel={resolvedDevName()}
                      disabled={!selectedFilmKey()}
                      allowCustom
                      onSelect={(k) => selectDeveloper(k)}
                      onSelectCustom={(name) => selectDeveloper(CUSTOM_DEVELOPER_KEY, name)}
                      onClear={() => selectDeveloper("")}
                    />
                  </div>

                  <div class="sub-fields">
                    <div class="sub-field sub-field-full">
                      <label for="recipeSelect">Recipe Variant</label>
                      <select id="recipeSelect" value={selectedRecipeId()} onChange={(e) => handleVariantChange(e.currentTarget.value)} disabled={!hasFilmAndDev()}>
                        <Show when={hasFilmAndDev()} fallback={<option value="">Select film and developer</option>}>
                          <Show when={hasVerified()} fallback={<option value={CUSTOM_RECIPE_ID}>Custom Recipe (no verified recipe available)</option>}>
                            <option value="">Select recipe</option>
                            <For each={variants()}>{(r) => <option value={String(r.id)}>{formatRecipeOption(r)}</option>}</For>
                            <option value={CUSTOM_RECIPE_ID}>Custom Recipe</option>
                          </Show>
                        </Show>
                      </select>
                    </div>

                    <div class="sub-field">
                      <button class="hint-sub-button" type="button" onClick={() => setActiveHint("dilution")} title="How to read dilutions">Dilution</button>
                      <Show
                        when={!isCustomRecipe()}
                        fallback={
                          <div class="custom-dilution-group">
                            <select id="customDilutionMode" class="custom-dilution-mode" aria-label="Dilution format" value={customDilutionMode()} onChange={(e) => setCustomDilutionMode(e.currentTarget.value)}>
                              <option value="ratio">1+</option>
                              <option value="stock">Stock</option>
                              <option value="other">Other</option>
                            </select>
                            <Show when={customDilutionMode() === "ratio"}>
                              <input id="customDilution" aria-label="Parts water per 1 part developer" type="number" min="0" step="any" inputMode="decimal" required placeholder="Parts water (e.g. 50)" value={customDilutionParts()} onInput={(e) => setCustomDilutionParts(e.currentTarget.value)} />
                            </Show>
                            <Show when={customDilutionMode() === "other"}>
                              <input id="customDilution" aria-label="Custom developer dilution" type="text" required placeholder="e.g. 1+1+100 or 2+3" value={customDilutionOther()} onInput={(e) => setCustomDilutionOther(e.currentTarget.value)} />
                            </Show>
                          </div>
                        }
                      >
                        <select id="dilSelect" aria-label="Dilution" value={selectedDilution()} onChange={(e) => handleDilutionChange(e.currentTarget.value)} disabled={!dilutions().length}>
                          <option value="">Select dilution</option>
                          <For each={dilutions()}>{(d) => <option value={d}>{d}</option>}</For>
                        </select>
                      </Show>
                    </div>

                    <div class="sub-field">
                      <button class="hint-sub-button" type="button" onClick={() => setActiveHint("tank")} title="Tank types and capacities">Tank</button>
                      <select id="tankSelect" aria-label="Tank" value={tankCapacity()} onChange={(e) => setTankCapacity(e.currentTarget.value)}>
                        <For each={["250", "300", "500", "600", "1000"]}>{(ml) => <option value={ml}>{ml} mL</option>}</For>
                      </select>
                    </div>

                    <Show when={isCustomRecipe()}>
                      <div class="sub-field">
                        <label for="customEi">Film speed (EI) *</label>
                        <input id="customEi" type="number" min="1" step="1" required value={customEi()} onInput={(e) => setCustomEi(e.currentTarget.value)} />
                        <p class="sub-field-hint">Use box speed if you shot normally.</p>
                      </div>
                      <div class="sub-field">
                        <label for="customFormat">Film format *</label>
                        <select id="customFormat" value={customFormat()} onChange={(e) => setCustomFormat(e.currentTarget.value)}>
                          <option value="135">35mm</option><option value="120">120</option><option value="sheet">Sheet</option><option value="any">Any format</option>
                        </select>
                      </div>
                      <div class="sub-field sub-field-full">
                        <label for="customTemperature">Developer temperature ({tempUnit() === "fahrenheit" ? "°F" : "°C"}) *</label>
                        <input
                          id="customTemperature" type="number" min={tempLimits().min} max={tempLimits().max} step="0.1" required value={customTempInput()}
                          onInput={(e) => {
                            const raw = e.currentTarget.value;
                            setCustomTempInput(raw);
                            const c = raw === "" ? null : temperatureToCelsius(raw, tempUnit());
                            setCustomTemperatureC(c === null ? "" : String(c));
                          }}
                        />
                      </div>
                    </Show>

                    <div class="sub-field sub-field-full">
                      <button class="hint-sub-button" type="button" onClick={() => setActiveHint("agitation")} title="Agitation methods and documentation">Agitation</button>
                      <select id="agitSelect" aria-label="Agitation" value={devAgitation()} onChange={(e) => setDevAgitation(e.currentTarget.value)}>
                        <For each={["standard", "ilford", "kodak", "rodinal", "stand"]}>{(k) => <option value={k}>{AGITATION_PRESETS[k].label}</option>}</For>
                      </select>
                    </div>

                    <Show when={effectiveRecipe()}>
                      <div class="sub-field sub-field-full" role="group" aria-labelledby="devTimeLabel">
                        <span id="devTimeLabel" class="sub-field-label">{isCustomRecipe() ? "Custom developer time" : "Developer time"} (mm : ss)</span>
                        <div class="inline-time">
                          <input type="number" min="0" max="120" value={devMinutes()} onInput={(e) => setDevMinutes(clampInt(e.currentTarget.value, 0, 120))} aria-label="Developer minutes" />
                          <span>:</span>
                          <input type="number" min="0" max="59" value={devSeconds()} onInput={(e) => setDevSeconds(clampInt(e.currentTarget.value, 0, 59))} aria-label="Developer seconds" />
                        </div>
                      </div>
                    </Show>
                    <Show when={devTimeError()}><p class="custom-time-error sub-field-full" role="alert">{devTimeError()}</p></Show>
                    <Show when={customRecipeError()}><p class="custom-time-error sub-field-full" role="alert">{customRecipeError()}</p></Show>
                  </div>

                  <Show when={mixSummary()}>
                    {(mix) => (
                      <div class="mix-box">
                        <span>{mix().label}</span>
                        <strong>{mix().formula}</strong>
                        <span>{mix().note}</span>
                        <Show when={mix().source}><span>{mix().source}</span></Show>
                        <span>{mix().metadata}</span>
                        <Show when={effectiveRecipe()?.notes}><span>{effectiveRecipe().notes}</span></Show>
                        <Show when={mix().reference}>{(r) => <a class="mix-ref-link" href={r().url} target="_blank" rel="noreferrer">{r().label}</a>}</Show>
                      </div>
                    )}
                  </Show>

                  <Show when={isCustomRecipe()}>
                    <div class="submission-prompt submission-prompt-setup">
                      <h3>Submit this custom recipe</h3>
                      <p>Open a pre-filled public GitHub issue with these values.</p>
                      <button class="contribution-button" type="button" disabled={Boolean(customRecipeError())} onClick={openSubmitModal}>Submit this recipe</button>
                    </div>
                  </Show>
                </fieldset>

                <StageSelectCard stage="04" id="stopSelect" label="Stop Bath" value={stopBathId()} onChange={setStopBathId} options={STOP_BATH_OPTIONS} onHint={() => setActiveHint("stop")}>
                  <Show when={stopBathId() === "custom"}>
                    <DurationInput label="Custom stop bath" seconds={customStopBathSeconds()} onChange={setCustomStopBathSeconds} />
                    <Show when={Number(customStopBathSeconds()) <= 0}><p class="custom-time-error" role="alert">Set a time greater than zero.</p></Show>
                  </Show>
                </StageSelectCard>

                <StageSelectCard stage="05" id="fixerSelect" label="Fixer" value={fixerId()} onChange={setFixerId} options={FIXER_OPTIONS} onHint={() => setActiveHint("fixer")}>
                  <Show when={fixerId() === "custom"}>
                    <DurationInput label="Custom fixer" seconds={customFixerSeconds()} onChange={setCustomFixerSeconds} />
                    <Show when={Number(customFixerSeconds()) <= 0}><p class="custom-time-error" role="alert">Set a time greater than zero.</p></Show>
                  </Show>
                </StageSelectCard>

                <StageSelectCard stage="06" id="hypoSelect" label="Hypo-Clear" value={hypoClearId()} onChange={setHypoClearId} options={HYPO_CLEAR_OPTIONS} onHint={() => setActiveHint("hypo")} />

                <StageSelectCard stage="07" id="washSelect" label="Wash" value={washId()} onChange={setWashId} options={WASH_OPTIONS}>
                  <Show when={washId() === "custom"}>
                    <div class="stage-time-grid">
                      <DurationInput label="Custom wash" displayLabel="Wash" seconds={customWashSeconds()} onChange={setCustomWashSeconds} />
                      <DurationInput label="Custom Photo-Flo" displayLabel="Photo-Flo" seconds={customPhotoFloSeconds()} onChange={setCustomPhotoFloSeconds} />
                    </div>
                    <Show when={Number(customWashSeconds()) <= 0}><p class="custom-time-error" role="alert">Set a wash time greater than zero. Set Photo-Flo to zero to omit.</p></Show>
                  </Show>
                </StageSelectCard>

                <Show when={customTimeError()}><p class="custom-time-summary" role="alert">{customTimeError()}</p></Show>
                <button ref={startButtonRef} class="primary-button" type="submit" disabled={!canStart() || processType() === "c41"}>
                  Start Development Timer
                </button>
                </div>
                <Show when={processType() === "c41"}>
                  <div class="c41-tape-overlay" role="status" aria-live="polite">
                    <div class="c41-tape-strip"><span>UNDER CONSTRUCTION &nbsp;·&nbsp; UNDER CONSTRUCTION &nbsp;·&nbsp; UNDER CONSTRUCTION</span></div>
                  </div>
                </Show>
              </form>
            </section>
          </Show>

          <Show when={screen() === "timer" && currentStep()}>
            <section class="timer-screen" classList={{ "is-landscape": timerOrientation() === "landscape" }}>
              <div class="vfd-stage-console" aria-label="Process stage and step progress">
                <ol class="vfd-stage-tabs" aria-label="Development stages">
                  <For each={activeSteps()}>
                    {(step, i) => (
                      <li class="vfd-stage-tab" classList={{ "is-done": i() < stepIndex(), "is-active": i() === stepIndex() }} aria-current={i() === stepIndex() ? "step" : undefined}>
                        <Show when={i() < stepIndex()}><span class="vfd-tab-check" aria-hidden="true">✓</span></Show>
                        <span>{step.name}</span>
                      </li>
                    )}
                  </For>
                </ol>
                <div class="vfd-progress-panel">
                  <div class="vfd-progress-meta">
                    <span>Step {stepIndex() + 1} of {activeSteps().length} · {currentStep().name}</span>
                    <span class="vfd-progress-digits">{formatTime(elapsedSeconds())} / {formatTime(currentStep().seconds)}</span>
                  </div>
                  <div class="vfd-progress-track" role="progressbar" aria-label={`${currentStep().name} progress`} aria-valuemin="0" aria-valuemax={currentStep().seconds} aria-valuenow={Math.min(elapsedSeconds(), currentStep().seconds)}>
                    <div class="vfd-progress-fill" style={{ width: `${stepProgressPct()}%` }} />
                    <div class="vfd-progress-pips" aria-hidden="true">
                      <For each={agitationMarkers()}>
                        {(m) => <span class="vfd-pip" classList={{ "is-passed": !waitingForPour() && elapsedSeconds() >= m.atSeconds }} style={{ left: `${m.pct}%` }} title={`Agitate at ${formatTime(m.atSeconds)}`} />}
                      </For>
                    </div>
                  </div>
                  <div class="vfd-progress-legend">
                    <span>
                      <span class="vfd-pip-swatch" aria-hidden="true" /> Agitate point
                      <Show when={agitationMarkers().length > 0}>
                        <span class="sr-only"> ({agitationMarkers().map((m) => formatTime(m.atSeconds)).join(", ")})</span>
                      </Show>
                    </span>
                    <span>{Math.round(stepProgressPct())}%</span>
                  </div>
                </div>
              </div>

              <div class="timer-console-grid">
                <div class="timer-center-col">
                  <div class="timer-display" role="timer">{formatTime(remainingSeconds())}</div>
                  <div class="instruction-panel">
                    <p class="instruction-kicker">{currentInstruction().kicker}</p>
                    <h1 ref={timerHeadingRef} tabIndex="-1">{currentInstruction().title}</h1>
                    <p>{currentInstruction().detail}</p>
                    <Show when={nextStep()}>{(next) => <p class="up-next">Up next: <strong>{next().name}</strong> ({formatTime(next().seconds)})</p>}</Show>
                  </div>
                </div>

                <div class="tank-stage" classList={{ "is-agitating": !waitingForPour() && !isPaused() && currentInstruction().phase !== "rest", "is-pouring": waitingForPour() }}>
                  <img src={waitingForPour() ? "./assets/images/canister-vfd-pour.svg" : "./assets/images/canister-vfd.svg"} alt={waitingForPour() ? "Pouring developing tank" : "Developing tank"} width="720" height="720" />
                </div>

                <div class="vcr-deck" role="group" aria-label="Process transport controls">
                  <button
                    class="vcr-key vcr-key-play" type="button"
                    aria-label={waitingForPour() ? `Pour and start ${currentStep().name}` : isPaused() ? "Resume timer" : "Pause timer"}
                    title={waitingForPour() ? `Pour & Start ${currentStep().name}` : isPaused() ? "Play / Resume (Space)" : "Pause (Space)"}
                    onClick={() => (waitingForPour() ? runCurrentStepClock() : togglePause())}
                  >
                    <Icon name={waitingForPour() || isPaused() ? "play" : "pause"} />
                  </button>
                  <button class="vcr-key" type="button" aria-label="Skip to next step" title="Next step" onClick={() => { if (soundEnabled()) unlockAudio(); setSkippedCount((c) => c + 1); advanceStep(`Skipped to ${nextStep()?.name || "complete"}. `); }}>
                    <Icon name="skip" />
                  </button>
                  <button
                    class="vcr-key vcr-key-mute" type="button" aria-pressed={!soundEnabled()}
                    aria-label={soundEnabled() ? "Mute timer sounds" : "Unmute timer sounds"}
                    title={soundEnabled() ? "Mute" : "Muted (click to unmute)"}
                    onClick={() => setSoundEnabled(!soundEnabled())}
                  >
                    <Icon name={soundEnabled() ? "soundOn" : "soundOff"} />
                  </button>
                  <button class="vcr-key" type="button" aria-label="Reset process" title="Eject / Reset" onClick={resetProcess}>
                    <Icon name="eject" />
                  </button>
                </div>
              </div>
            </section>
          </Show>

          <Show when={screen() === "complete"}>
            <section class="timer-screen">
              <div class="timer-display">00:00</div>
              <div class="tank-stage is-pouring"><img src="./assets/images/canister-vfd-pour.svg" alt="Pouring developing tank" width="720" height="720" /></div>
              <div class="instruction-panel">
                <p class="instruction-kicker">
                  {skippedCount() > 0
                    ? `Finished (${skippedCount()} ${skippedCount() === 1 ? "step" : "steps"} skipped)`
                    : `All ${activeSteps().length} steps complete`}
                </p>
                <h1 ref={completeHeadingRef} tabIndex="-1">Development process finished.</h1>
                <p>{hasPhotoFlo() ? "Remove your film from the Photo-Flo bath and hang to dry in a dust-free spot." : "Remove your film from the wash and hang to dry in a dust-free spot."}</p>
              </div>
              <Show when={isCustomRecipe()}>
                <div class="submission-prompt">
                  <h3>Submit this recipe?</h3>
                  <p>Review the film, developer, dilution, time, temperature, and agitation before opening a draft GitHub issue.</p>
                  <button class="contribution-button" type="button" onClick={openSubmitModal}>Review recipe submission</button>
                </div>
              </Show>
              <div class="submission-prompt">
                <h3>Support darkTimer</h3>
                <p>darkTimer is free and open-source. If it helped develop this roll, consider a tip on Ko-fi.</p>
                <a class="contribution-button support-kofi-button" href="https://ko-fi.com/mikey_247" target="_blank" rel="noreferrer">
                  <Icon name="kofi" class="github-icon" /><span>Donate on Ko-fi</span>
                </a>
              </div>
              <button class="primary-button primary-button-inline" type="button" onClick={resetProcess}>
                {isCustomRecipe() ? "No, develop another roll" : "Develop another roll"}
              </button>
            </section>
          </Show>
        </main>

        <footer>
          <div class="footer-notes">
            <p class="privacy-note"><button class="footer-policy-button" type="button" onClick={() => setActiveHint("privacy")}>Privacy Policy</button></p>
            <p class="disclaimer-note">Times are starting points, not guarantees. The manufacturer label and SDS control. darkTimer is independent and not affiliated with named manufacturers.</p>
          </div>
          <div class="footer-links">
            <div class="header-toggle">
              <span class="toggle-label" aria-hidden="true">TEMP</span>
              <VcrSwitch
                checked={tempUnit() === "celsius"}
                ariaLabel="Use Celsius"
                variant="vcr-switch-temp"
                label={tempUnit() === "celsius" ? "°C" : "°F"}
                onToggle={() => setTempUnit(tempUnit() === "fahrenheit" ? "celsius" : "fahrenheit")}
              />
            </div>
            <a class="github-link" href="https://ko-fi.com/mikey_247" target="_blank" rel="noreferrer"><Icon name="kofi" class="github-icon" /><span>Ko-fi</span></a>
            <a class="github-link" href="https://github.com/mjdelro/darktimer-app" target="_blank" rel="noreferrer"><Icon name="github" class="github-icon" /><span>GitHub</span></a>
          </div>
        </footer>
      </div>

      <Suspense>
        <Show when={activeHint()}><GuideModal activeHint={activeHint()} onClose={() => setActiveHint(null)} /></Show>
        <Show when={showSubmitModal() && effectiveRecipe()}>
          <SubmitModal
            recipe={effectiveRecipe()} timeDisplay={formatTime(totalDevSeconds())}
            tempDisplay={customTempInput()} tempUnit={tempUnit()}
            onClose={() => { setShowSubmitModal(false); queueMicrotask(() => submitReturnTarget?.focus()); }}
          />
        </Show>
      </Suspense>
    </>
  );
}
