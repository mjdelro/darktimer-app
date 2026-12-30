import { createEffect, For, onCleanup, Show } from "solid-js";
import { trapDialogFocus } from "./dialog.js";

const GUIDE_TITLES = {
  presoak: "Presoak (pre-wet)",
  dilution: "How to read dilutions",
  tank: "Tank types & capacities",
  agitation: "Agitation methods",
  stop: "Stop bath",
  fixer: "Fixer & clearing time",
  hypo: "Hypo-clear / wash aid",
  privacy: "Privacy policy"
};

function RefBox(props) {
  return (
    <div class="crt-examples">
      <p class="crt-examples-label">{props.label || "Official references"}</p>
      <For each={props.links}>
        {(link) => (
          <p>
            <a href={link.href} target="_blank" rel="noreferrer">{link.text}</a>
            <Show when={link.extra}>
              {" "}(<a href={link.extra.href} target="_blank" rel="noreferrer">{link.extra.text}</a>)
            </Show>
          </p>
        )}
      </For>
    </div>
  );
}

export default function GuideModal(props) {
  let hintDialog;
  let hintCloseButton;

  createEffect(() => {
    if (!props.activeHint) return;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); props.onClose(); return; }
      trapDialogFocus(e, hintDialog);
    };
    document.addEventListener("keydown", onKey);
    queueMicrotask(() => hintCloseButton?.focus());
    onCleanup(() => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    });
  });

  return (
    <div class="crt-backdrop" role="dialog" aria-modal="true" aria-labelledby="guide-title" onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
      <div class="crt-dialog" ref={hintDialog}>
        <div class="crt-dialog-header">
          <h2 class="crt-dialog-title" id="guide-title">{GUIDE_TITLES[props.activeHint] || ""}</h2>
          <button class="crt-close" ref={hintCloseButton} type="button" aria-label="Close guide" onClick={props.onClose}>×</button>
        </div>
        <div class="crt-dialog-body">
          <Show when={props.activeHint === "presoak"}>
            <p>A presoak fills the tank with tempered water before developer to stabilize temperature, soften gelatin, and rinse water-soluble anti-halation dyes.</p>
            <ul class="crt-list">
              <li><strong>Agitated (1–2 min)</strong>: Gentle continuous agitation for 120, sheet, or Foma stocks.</li>
              <li><strong>Stand (5–15 min)</strong>: Swirl 10s to dislodge bubbles, let sit, then drain thoroughly.</li>
              <li><strong>When to skip</strong>: <strong>Ilford</strong> recommends against presoaking their films; <strong>Kodak</strong> does not require it for small-tank processing.</li>
            </ul>
            <RefBox links={[
              { href: "https://www.ilfordphoto.com/amfile/file/download/file/1919/product/689/", text: "Ilford Film Processing Technical Information" },
              { href: "https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/edbwf_0.pdf", text: "Kodak Processing Black-and-White Films (ED-BWF)" }
            ]} />
          </Show>

          <Show when={props.activeHint === "dilution"}>
            <p>Dilutions tell you how much concentrate to mix with water for a single tank:</p>
            <ul class="crt-list">
              <li><strong><code>1+50</code> or <code>1:4</code></strong>: <strong>1 part developer</strong> + <strong>50</strong> (or <strong>4</strong>) <strong>parts water</strong>.</li>
              <li><strong><code>Stock</code></strong>: Ready to use straight from the bottle with no water added.</li>
              <li><strong><code>B (1+31)</code></strong>: Kodak HC-110 letter code paired with its exact ratio.</li>
            </ul>
            <div class="crt-examples">
              <p class="crt-examples-label">Examples</p>
              <p><code>1+50</code> in 250 mL → <strong>4.9 mL</strong> dev + <strong>245.1 mL</strong> water</p>
              <p><code>1+1</code> in 500 mL → <strong>250 mL</strong> dev + <strong>250 mL</strong> water</p>
              <p><code>Stock</code> in 500 mL → <strong>500 mL</strong> stock (0 mL water)</p>
            </div>
          </Show>

          <Show when={props.activeHint === "tank"}>
            <p>Pick a volume that fully covers your reels:</p>
            <ul class="crt-list">
              <li><strong>Stainless steel (Nikor, Hewes)</strong>: <strong>250 mL</strong> (1× 35mm) or <strong>500 mL</strong> (2× 35mm / 1× 120).</li>
              <li><strong>Plastic daylight (Paterson, AP)</strong>: <strong>300 mL</strong> (1× 35mm), <strong>500 mL</strong> (1× 120), <strong>600 mL</strong> (2× 35mm).</li>
              <li><strong>Jobo 1500 / 2500</strong>: Full base-printed volume for inversion (<strong>485–1000 mL</strong>); roughly half for rotary.</li>
            </ul>
            <div class="crt-examples">
              <p class="crt-examples-label">Quick tip</p>
              <p>Most plastic tanks mold the required mL per roll directly into the base.</p>
            </div>
          </Show>

          <Show when={props.activeHint === "agitation"}>
            <p>Agitation refreshes developer at the emulsion. Invert smoothly with a wrist twist, then tap the base to dislodge bubbles.</p>
            <ul class="crt-list">
              <li><strong>60s + 10s / min</strong>: Continuous first minute, then 10s (3–4 inversions) every minute.</li>
              <li><strong>Ilford (10s / min)</strong>: 4 inversions in the first 10s of every minute.</li>
              <li><strong>Kodak (30s + 5s / 30s)</strong>: 30s initial, then 5s (5–7 inversions) every 30s.</li>
              <li><strong>Rodinal (10s / min)</strong>: 10s agitation, 50s rest per minute.</li>
              <li><strong>Stand</strong>: 60s initial agitation, then rest undisturbed (typically 45–60 min).</li>
            </ul>
            <RefBox label="Official documentation" links={[
              { href: "https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/edbwf_0.pdf", text: "Kodak Processing Black-and-White Films (ED-BWF)" },
              { href: "https://www.ilfordphoto.com/amfile/file/download/file/1919/product/689/", text: "Ilford Film Processing Technical Information" },
              { href: "https://www.adox.de/adox-chemie/adox-filmentwickler/rodinal-adonal/", text: "ADOX Rodinal / Adonal Instructions" }
            ]} />
          </Show>

          <Show when={props.activeHint === "stop"}>
            <p>Stop bath neutralizes alkaline developer carried over on the film and extends acid fixer life.</p>
            <ul class="crt-list">
              <li><strong>Acid indicator stop</strong>: Ilfostop (10s) or Kodak Indicator Stop Bath (30s). Follow your current label.</li>
              <li><strong>Water rinse</strong>: Two 30s fills with tempered water. Recommended for alkaline/near-neutral fixers like <strong>TF-4</strong>, <strong>TF-5</strong>, or staining developers.</li>
            </ul>
            <RefBox links={[
              { href: "https://www.ilfordphoto.com/ilfostop/", text: "Ilford Ilfostop Product & Technical Information" },
              { href: "https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/e103cf.pdf", text: "Kodak Chemicals for Black-and-White Films (E-103CF)" },
              { href: "https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/edbwf_0.pdf", text: "Kodak Processing Black-and-White Films (ED-BWF)" }
            ]} />
          </Show>

          <Show when={props.activeHint === "fixer"}>
            <p>Fixer dissolves unexposed silver halides so negatives become permanent and light-safe.</p>
            <ul class="crt-list">
              <li><strong>Rapid fixers</strong>: Times vary by film, dilution, and exhaustion. T-grain films often need longer.</li>
              <li><strong>Conventional powder fixer</strong>: Sodium thiosulfate takes longer (typically <strong>5–10 min</strong>).</li>
              <li><strong>Clip test (2× rule)</strong>: Time how long a scrap leader clears in room light, then fix for <strong>twice that time</strong>.</li>
            </ul>
            <RefBox links={[
              { href: "https://www.ilfordphoto.com/rapid-fixer/", text: "Ilford Rapid Fixer Product & Technical Information" },
              { href: "https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/e103cf.pdf", text: "Kodak Fixer and Rapid Fixer Reference (E-103CF)" },
              { href: "https://www.freestylephoto.com/static/pdf/pages/product_pdfs/formulary/FormularyTF4Fixer03-0141-1.pdf", text: "Photographers' Formulary TF-4 instructions" },
              { href: "https://stores.photoformulary.com/tf-5-archival-fix/", text: "Photographers' Formulary TF-5 Archival Fixer", extra: { href: "https://stores.photoformulary.com/content/03-0200.pdf", text: "instructions PDF" } }
            ]} />
          </Show>

          <Show when={props.activeHint === "hypo"}>
            <p>Hypo-clearing agents (wash aids) help remove residual thiosulfate from acid fixers faster with less water.</p>
            <ul class="crt-list">
              <li><strong>When to use</strong>: After acid fixers (Ilford Rapid, Kodak Rapid, Kodak Powder) to cut archival wash times to ~5 min.</li>
              <li><strong>When to skip</strong>: Optional with the Ilford 5-10-20 wash, and <strong>not needed</strong> with alkaline or near-neutral archival fixers like TF-4 and TF-5.</li>
            </ul>
            <RefBox links={[
              { href: "https://business.kodakmoments.com/sites/default/files/wysiwyg/pro/chemistry/e103cf.pdf", text: "Kodak Hypo Clearing Agent Reference (E-103CF)" },
              { href: "https://www.ilfordphoto.com/washaid/", text: "Ilford Washaid Product & Technical Information" }
            ]} />
          </Show>

          <Show when={props.activeHint === "privacy"}>
            <p>Recipe selections stay in your browser and are not sent to a darkTimer data server. Static hosting may still receive standard web request metadata.</p>
            <ul class="crt-list">
              <li><strong>Client-side only</strong>: No cookies, analytics, accounts, or session tracking.</li>
              <li><strong>External links</strong>: Opening manufacturer references, Ko-fi, or a draft GitHub issue sends a normal request to that third party.</li>
            </ul>
            <RefBox label="Full statement" links={[{ href: "https://github.com/mjdelro/darktimer-app/blob/main/PRIVACY.md", text: "View PRIVACY.md on GitHub" }]} />
          </Show>
        </div>
      </div>
    </div>
  );
}
