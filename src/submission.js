const REPO_ISSUES_URL = "https://github.com/mjdelro/darktimer-app/issues/new";

export const SUBMISSION_TYPES = [
  {
    value: "community-test",
    label: "Personal darkroom test",
    confidence: "community-reported",
    sourceKind: "community-contribution",
    licenseBasis: "Original empirical test result intentionally contributed under Apache-2.0"
  },
  {
    value: "manufacturer-publication",
    label: "Manufacturer publication",
    confidence: "manufacturer-published",
    sourceKind: "manufacturer-publication",
    licenseBasis: "Facts manually transcribed from a manufacturer technical publication"
  }
];

export const AGITATION_SUBMISSION_OPTIONS = [
  { value: "standard", label: "60s initial + 10s / min (Standard)" },
  { value: "ilford", label: "Ilford (10s / min)" },
  { value: "kodak", label: "Kodak (30s + 5s / 30s)" },
  { value: "rodinal", label: "Rodinal (10s / min)" },
  { value: "stand", label: "Stand (60s initial only)" }
];

const submissionTypeFor = (value) => SUBMISSION_TYPES.find((o) => o.value === value) || SUBMISSION_TYPES[0];
const markdownCell = (value) => String(value ?? "").replace(/\r?\n/g, " ").replace(/\|/g, "\\|").trim();
const slug = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);

function parseUrl(value) {
  try { return new URL(value); } catch { return null; }
}
const isHttpsUrl = (value) => parseUrl(value)?.protocol === "https:";
const isDiscordUrl = (value) => {
  const host = parseUrl(value)?.hostname.toLowerCase() || "";
  return /(^|\.)discord(app)?\.com$/.test(host);
};

export function parseTimeToSeconds(raw) {
  const match = String(raw || "").trim().match(/^(\d{1,3}):([0-5]\d)$/);
  if (!match) return null;
  const total = Number(match[1]) * 60 + Number(match[2]);
  return total > 0 ? total : null;
}

export function parseTempToC(rawValue, unit) {
  const num = Number(rawValue);
  if (!Number.isFinite(num)) return null;
  const c = unit === "fahrenheit" ? ((num - 32) * 5) / 9 : num;
  return Math.round(c * 10) / 10;
}

export function validateRecipeSubmission(data) {
  const required = [
    [data.film, "Enter the film stock."],
    [data.developer, "Enter the developer."],
    [data.dilution, "Enter the dilution."],
    [data.attribution, "Enter a contributor credit or publisher."],
    [data.sourceTitle, "Enter a test-log or publication title."],
    [data.retrievedDate, "Enter the submission or retrieval date."]
  ];
  const missing = required.find(([v]) => !String(v || "").trim());
  if (missing) return missing[1];
  if (!parseTimeToSeconds(data.time)) return "Enter development time in mm:ss format, for example 07:30.";
  const tempC = parseTempToC(data.temperature, data.temperatureUnit);
  if (tempC === null || tempC <= 0 || tempC > 50) return "Enter a development temperature between 0 and 50 degrees Celsius.";
  const ei = Number(data.ei);
  if (!Number.isInteger(ei) || ei <= 0) return "Enter a positive whole-number exposure index.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.retrievedDate || ""))) return "Enter a valid submission or retrieval date.";
  if (!SUBMISSION_TYPES.some((o) => o.value === data.submissionType)) return "Choose a valid source type.";
  if (!["135", "120", "sheet", "any"].includes(data.format)) return "Choose a valid film format.";
  if (!AGITATION_SUBMISSION_OPTIONS.some((o) => o.value === data.agitation)) return "Choose a supported agitation method.";

  const sourceUrl = String(data.sourceUrl || "").trim();
  if (sourceUrl && !isHttpsUrl(sourceUrl)) return "Source links must use HTTPS.";
  if (sourceUrl && isDiscordUrl(sourceUrl)) return "Do not use a private Discord message or attachment as the public source URL.";
  if (submissionTypeFor(data.submissionType).value === "manufacturer-publication" && !isHttpsUrl(sourceUrl)) {
    return "Add the manufacturer's public HTTPS source URL.";
  }
  return data.certified ? "" : "Confirm the source, permission, and Apache-2.0 certification.";
}

export function buildRecipeIssueUrl(data) {
  const seconds = parseTimeToSeconds(data.time);
  const temperatureC = parseTempToC(data.temperature, data.temperatureUnit);
  const ei = Number(data.ei);
  const attribution = String(data.attribution || "").trim();
  const sourceTitle = String(data.sourceTitle || "").trim();
  const notes = String(data.notes || "").trim();
  const type = submissionTypeFor(data.submissionType);
  const isCommunity = type.value === "community-test";
  const issueSourceId = isCommunity
    ? "community-issue-ISSUE_NUMBER"
    : `${slug(attribution)}-${slug(sourceTitle)}` || "manufacturer-source";

  const sourceEntry = {
    id: issueSourceId,
    kind: type.sourceKind,
    title: sourceTitle,
    publisher: attribution,
    url: isCommunity ? "https://github.com/mjdelro/darktimer-app/issues/ISSUE_NUMBER" : String(data.sourceUrl || "").trim(),
    retrievedAt: data.retrievedDate,
    licenseBasis: type.licenseBasis
  };

  const catalogEntry = {
    film: String(data.film || "").trim(),
    developer: String(data.developer || "").trim(),
    dilution: String(data.dilution || "").trim(),
    seconds: seconds || 0,
    temperatureC: temperatureC ?? 20,
    ei: Number.isFinite(ei) && ei > 0 ? ei : null,
    format: data.format,
    sourceId: issueSourceId,
    confidence: type.confidence,
    agitation: data.agitation,
    ...(notes ? { notes } : {})
  };

  const tempDisplay = `${data.temperature}${data.temperatureUnit === "fahrenheit" ? "°F" : "°C"}${temperatureC !== null ? ` (${temperatureC}°C)` : ""}`;
  const agitationLabel = AGITATION_SUBMISSION_OPTIONS.find((o) => o.value === data.agitation)?.label || data.agitation;
  const row = (k, v) => `| **${k}** | ${markdownCell(v)} |`;

  const body = [
    "### Recipe details", "| Field | Value |", "| :--- | :--- |",
    row("Film", catalogEntry.film),
    row("Developer", catalogEntry.developer),
    row("Dilution", catalogEntry.dilution),
    row("EI", catalogEntry.ei ?? "Not specified"),
    row("Format", catalogEntry.format),
    row("Time", `${String(data.time || "").trim()} (${catalogEntry.seconds}s)`),
    row("Temperature", tempDisplay),
    row("Agitation", agitationLabel),
    row("Process notes or limits", notes || "None"),
    "",
    "### Source and permission", "| Field | Value |", "| :--- | :--- |",
    row("Source type", type.label),
    row("Contributor credit / publisher", attribution),
    row("Title", sourceTitle),
    row("Public source URL", String(data.sourceUrl || "").trim() || "This GitHub issue"),
    row(isCommunity ? "Submission date" : "Retrieval date", data.retrievedDate),
    row("License basis", type.licenseBasis),
    "",
    "### Source JSON",
    ...(isCommunity ? ["Replace `ISSUE_NUMBER` with this issue's number before merging."] : []),
    "```json", JSON.stringify(sourceEntry, null, 2), "```",
    "",
    "### Recipe JSON",
    "```json", JSON.stringify(catalogEntry, null, 2), "```",
    "",
    "### Contribution certification",
    ...(isCommunity
      ? [
          "- [x] I confirm this recipe comes from my own testing or I have the tester's written permission to publish it and use the attribution shown above.",
          "- [x] This recipe was not copied from a third-party database, table, or user notes."
        ]
      : ["- [x] I manually transcribed these minimum factual values from the named manufacturer publication, not from a third-party database or table."]),
    "- [x] I intentionally submit these factual values and any original notes for inclusion in darkTimer under Apache-2.0.",
    "",
    `Submitted by: ${markdownCell(attribution)}`
  ].join("\n");

  const title = `Recipe: ${catalogEntry.film} in ${catalogEntry.developer} ${catalogEntry.dilution} (${String(data.time || "").trim()})`;
  return `${REPO_ISSUES_URL}?${new URLSearchParams({ title, labels: "recipe-submission", body }).toString()}`;
}
