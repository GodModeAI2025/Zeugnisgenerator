"use strict";
const $ = (s) => document.querySelector(s),
  esc = escapeText;
const icons = {
  brand: "M6 3.5h8l4 4V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5q0-1.5 2-1.5ZM14 4v4h4M8 11h6m-6 4h3m2 2 2 2 6-7",
  lock: "M7 10V7a5 5 0 1 1 10 0v3M5 10h14v11H5zM12 14v3",
  plus: "M12 5v14M5 12h14",
  folder: "M3 19V5h7l2 3h9v11zM3 11h18",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  expand: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  next: "M4 12h16m-6-6 6 6-6 6",
  back: "M20 12H4m6-6-6 6 6 6",
  close: "m6 6 12 12M6 18 18 6",
  check: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6",
  warn: "M12 3 2 20h20ZM12 9v4m0 3v.1",
  doc: "M6 3h8l5 5v13H5V3h1m8 0v6h5M9 13h6m-6 4h5",
  csv: "M3 4h18v16H3zM3 9h18M3 14h18M10 9v11",
  load: "M12 15V3m-5 5 5-5 5 5M3 15v5h18v-5",
  print: "M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zm11-2h1",
  trash: "M4 6h16M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  user: "M15 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM5 20v-1a7 5 0 1 1 14 0v1",
};
function icon(k) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
}
document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
const stages = ["Person", "Werdegang", "Beurteilung", "Brief"];
let draft = sample(),
  step = 0,
  dirty = false,
  records = [],
  toastId;
const modal = $("#modal");
function notify(text) {
  const t = $("#toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastId);
  toastId = setTimeout(() => {
    t.hidden = true;
  }, 3800);
}
function getPath(key) {
  const [k, i, a] = key.split(".");
  return k === "jobs" ? draft.jobs[Number(i)][a] : draft[k];
}
function input(k, label, wide = false, type = "text", placeholder = "") {
  const val = esc(getPath(k)),
    attrs = `data-field="${k}" placeholder="${esc(placeholder)}"`;
  const control =
    type === "area"
      ? `<textarea ${attrs} rows="3" maxlength="16000">${val}</textarea>`
      : `<input ${attrs} type="${type}" value="${val}" maxlength="240" ${type === "date" ? 'min="0001-01-01" max="9999-12-31"' : ""}>`;
  return `<label class="${wide ? "wide" : ""}">${label}${control}</label>`;
}
function select(k, label, options, wide = false) {
  return `<label class="${wide ? "wide" : ""}">${label}<select data-field="${k}">${Object.entries(options)
    .map(([v, t]) => `<option value="${v}" ${getPath(k) === v ? "selected" : ""}>${esc(t)}</option>`)
    .join("")}</select></label>`;
}
function tick(k, label) {
  return `<label class="choice wide"><input type="checkbox" data-field="${k}" ${draft[k] ? "checked" : ""}>${label}</label>`;
}
function bilingual(k, label, type = "text", placeholder = "") {
  return langs(draft)
    .map((en) =>
      input(
        k + (en ? "En" : ""),
        label + (en ? " · EN" : draft.lang === "both" ? " · DE" : ""),
        true,
        type,
        placeholder,
      ),
    )
    .join("");
}
function titlebar(label, extra = "") {
  return `<div class="titlebar"><h1 id="currentTitle" tabindex="-1">${label}</h1>${extra}</div>`;
}
function person() {
  const d = draft;
  return (
    titlebar(
      "Person & Zeitraum",
      d.demo
        ? '<span class="badge">Beispieldaten</span>'
        : `<button class="link" data-do="csv">${icon("csv")}CSV importieren</button>`,
    ) +
    `<div class="grid">
${select("kind", "Zeugnisart", { end: "Endzeugnis", interim: "Zwischenzeugnis", training: "Ausbildungszeugnis", internship: "Praktikumszeugnis" })}
${select("pronoun", "Personenbezug", { name: "Voller Name", she: "sie / she", he: "er / he" })}
${input("name", "Vor- und Nachname", true, "text", "z. B. Alex Winter")}
${input("company", "Unternehmen", true, "text", "Name laut Briefkopf")}
${input("jobs.0.from", "Beginn", false, "date")}
${d.kind === "interim" ? '<p class="small" style="align-self:end">Laufendes Beschäftigungsverhältnis</p>' : input("jobs." + (d.jobs.length - 1) + ".to", "Ende", false, "date")}
    </div><hr><div class="grid">
${select("gender", "Schreibweise für Personengruppen", { neutral: "Neutral · Team", plain: "Ohne Genderung · Kollegen", pair: "Paarform · Kolleginnen und Kollegen", star: "Stern · Kolleg*innen", colon: "Doppelpunkt · Kolleg:innen" }, true)}
${tick("qualified", "Leistung und Verhalten beurteilen")}
${d.kind === "interim" ? bilingual("reason", "Anlass als Satz (optional)", "area") : ""}
${d.kind === "training" ? bilingual("goal", "Ausbildungsziel") + bilingual("skills", "Erworbene Fähigkeiten und Kenntnisse", "area") : ""}
    </div>
    ${d.demo ? `<div class="hint">${icon("user")}<span>Fiktives Beispiel · Mit „Neu“ beginnst du ohne Vorgaben.</span></div>` : ""}`
  );
}
function jobs() {
  return (
    titlebar("Werdegang") +
    draft.jobs
      .map((j, i) => {
        const prefix = "jobs." + i + ".";
        return `<section class="station">
  <div class="row"><h3>Station ${i + 1}</h3>
  ${draft.jobs.length > 1 ? `<button class="link danger" data-do="remove" data-i="${i}">${icon("trash")}Entfernen</button>` : ""}</div>
  <div class="grid">
  <button data-do="library" data-i="${i}" class="wide">${icon("bookmark")}${tr("Berufsbild auswählen", "Choose a profile")}</button>
  <div class="catalogue-caption wide">${
    j.esco.length
      ? tr("Mit ESCO-Quellenhinweis im Zeugnis", "Includes an ESCO credit in the reference")
      : catalogue.roles.length +
        tr(" Muster · ", " curated profiles · ") +
        esco.roles.length.toLocaleString(tr("de-DE", "en-GB")) +
        tr(" ESCO-Berufe · DE / EN", " ESCO occupations · DE / EN")
  }</div>
  ${bilingual(prefix + "role", "Funktion oder Ausbildung")}
  ${input(prefix + "from", "Von", false, "date")}
  ${draft.kind === "interim" && i === draft.jobs.length - 1 ? "" : input(prefix + "to", "Bis", false, "date")}
  ${bilingual(prefix + "tasks", "Aufgaben · eine pro Zeile", "area")}
  </div><button class="link" data-do="remember" data-i="${i}">Als eigenes Berufsbild merken</button>
</section>`;
      })
      .join("") +
    `<button data-do="add">${icon("plus")}Station hinzufügen</button>`
  );
}
function grades() {
  const d = draft;
  if (!d.qualified)
    return (
      titlebar("Beurteilung") +
      "<p>Für dieses Zeugnis sind Angaben zu Leistung und Verhalten ausgeschaltet.</p><hr>" +
      tick("qualified", "Beurteilung aufnehmen")
    );
  const count = active(d).filter((k) => BY_ID[k].optional).length;
  return (
    titlebar(
      tr("Beurteilung", "Assessment"),
      `<button class="link" data-do="clearGrades">${tr("Noten leeren", "Clear grades")}</button>`,
    ) +
    tick("lead", tr("Führungsverantwortung berücksichtigen", "Include leadership responsibilities")) +
    `<button class="extra-button" data-do="extras">${icon("plus")}${tr("Kriterien auswählen", "Select criteria")}<span>${count} / ${extraIds.length}</span></button>
    <div class="scorelegend"><span>1 · ${tr("Sehr gut", "Excellent")}</span><span>5 · ${tr("Mangelhaft", "Unsatisfactory")}</span></div>` +
    active(d)
      .map((k) => {
        const c = BY_ID[k],
          label = tr(c.label, c.en);
        const alt = d.alternatives.includes(k);
        return `<div class="score ${k === "total" ? "total" : ""}"><span class="score-name">${bilingualLabel({ de: c.label, en: c.en })}
      <button class="link wording" data-do="wording" data-k="${k}" ${d.grades[k] ? "" : "disabled"}
        aria-label="${esc(label + " · " + tr("Formulierung vergleichen", "Compare wording"))}">
        ${tr("Wortlaut", "Wording")} ${alt ? "B" : "A"} ${icon("next")}</button></span>
       <div role="group" aria-label="${esc(label)}" class="radio">${catalogue.grades
         .map(
           ({ label, en, grade }) =>
             `<button data-do="grade" data-k="${k}" data-i="${grade}" aria-pressed="${d.grades[k] === grade}" title="${esc(tr(label, en))}" aria-label="${grade} · ${esc(tr(label, en))}">${grade}</button>`,
         )
         .join("")}</div></div>`;
      })
      .join("") +
    `<p class="small">${tr("Gesamturteil selbst wählen. Erneut auf eine Note klicken, um sie zu entfernen. Über „Wortlaut“ die zweite Variante ansehen.", "Select the overall assessment yourself. Click a grade again to clear it. Use Wording to compare alternatives.")}</p><hr><div class="grid">` +
    bilingual(
      "notes",
      tr("Individuelle Ergänzung (optional)", "Additional comments (optional)"),
      "area",
      tr("Konkretes Ergebnis als ganzen Satz ergänzen", "Describe a specific result in a full sentence"),
    ) +
    "</div>"
  );
}
function compareWording(k) {
  const c = BY_ID[k],
    level = catalogue.grades[draft.grades[k] - 1];
  if (!level || !active(draft).includes(k)) return;
  show(
    tr(c.label, c.en),
    `<p>${tr("Stufe", "Grade")} ${level.grade} · ${esc(tr(level.label, level.en))}</p>
    <p class="small">${tr("Der gewählte Satzbaustein gilt für beide Sprachen. Die Bewertung bleibt erhalten.", "Choose a wording pair for both languages. The grade stays the same.")}</p>
    ${[false, true]
      .map(
        (
          alt,
          index,
        ) => `<button class="word-choice" data-do="chooseWording" data-k="${k}" data-i="${index}" aria-pressed="${draft.alternatives.includes(k) === alt}">
      <strong>${tr("Variante", "Option")} ${alt ? "B" : "A"}</strong>
      ${(draft.lang === "en" ? [1, 0] : [0, 1]).map((en) => `<span lang="${en ? "en" : "de"}"><b>${en ? "EN" : "DE"}</b> ${esc(wording(draft, k, en, alt))}</span>`).join("")}
    </button>`,
      )
      .join("")}`,
    true,
  );
}
function pickCriteria() {
  show(
    tr("Zusätzliche Kriterien", "Additional criteria"),
    `<div class="catalogue">
    <label>${tr("Kriterium oder Stichwort · DE / EN", "Criterion or keyword · DE / EN")}<input type="search" maxlength="160" id="criterionQ" autocomplete="off" placeholder="${tr("z. B. Belastbarkeit, Teamwork", "e.g. communication, Planung")}"></label>
    <div class="task-list extra-list">
    ${Object.entries(catalogue.groups)
      .filter(([id]) => id !== "core")
      .map(
        ([group, label]) => `<section class="task-group">
    <h3>${esc(tr(label.de, label.en))}</h3>
    ${group === "lead" && !draft.lead ? `<p class="small">${tr("Für diese Kriterien zuerst die Führungsverantwortung aktivieren.", "Enable leadership responsibilities to use these criteria.")}</p>` : ""}
    <div class="extra-grid">${catalogue.criteria
      .filter((c) => c.group === group && c.optional)
      .map(
        (c) => `<label class="pick-row">
      <input type="checkbox" data-extra="${c.id}" ${draft.extra.includes(c.id) ? "checked" : ""} ${c.leadOnly && !draft.lead ? "disabled" : ""}>
      <span>${bilingualLabel({ de: c.label, en: c.en }, true)}</span></label>`,
      )
      .join("")}</div></section>`,
      )
      .join("")}
      <p class="empty-state" id="noCriteria" hidden>${tr("Kein Zusatzkriterium gefunden.", "No additional criteria found.")}</p>
    </div>
    <div class="pick-actions"><span class="small" role="status" id="extraCount"></span>
    <button class="primary" data-do="useExtras">${tr("Auswahl übernehmen", "Apply criteria")}</button></div></div>`,
    true,
  );
  filterCriteria();
  $("#criterionQ").focus({ preventScroll: true });
}
function filterCriteria() {
  const words = searchTerms($("#criterionQ").value);
  let matches = 0,
    n = 0;
  for (const input of document.querySelectorAll("[data-extra]")) {
    const visible = containsTerms(criterionTerms(input.dataset.extra), words);
    input.closest("label").hidden = !visible;
    if (visible) matches++;
    if (input.checked && !input.disabled) n++;
  }
  for (const section of document.querySelectorAll(".extra-list section"))
    section.hidden = !section.querySelector("label:not([hidden])");
  $("#noCriteria").hidden = matches > 0;
  $("#extraCount").textContent = n + tr(" aktiv", " active");
}
function useExtras() {
  const selected = [...document.querySelectorAll("[data-extra]:checked")].map((x) => x.dataset.extra);
  const removed = draft.extra.filter((k) => !selected.includes(k));
  if (
    removed.some((k) => draft.grades[k]) &&
    !confirm(tr("Bewertungen für abgewählte Kriterien entfernen?", "Remove grades for deselected criteria?"))
  )
    return false;
  for (const k of removed) draft.grades[k] = 0;
  draft.alternatives = draft.alternatives.filter((k) => !removed.includes(k));
  draft.extra = selected;
  closeModal();
  return true;
}
function credits() {
  const m = esco.meta;
  show(
    tr("Quellen und Lizenzen", "Sources and licences"),
    `<div class="notices">
    <h3>${tr("Eigene Texte", "Original wording")}</h3>
    <p>${tr("Die Bewertungsformulierungen und die redaktionellen Musterprofile sind für diesen Generator geschrieben. Die Überschriften greifen auf die unten genannten Projekte zurück. Formeln dienen als Prüfhilfe. Eine fachliche oder rechtliche Freigabe steht aus.", "The assessment wording and curated job profiles were written for this tool. Categories draw on the projects below. Phrases help check free text. Professional and legal review is pending.")}</p>
    <h3>ESCO ${esc(m.version)} · ${esc(m.rights)}</h3>
    <p lang="en">${esc(m.credit)}</p><p>${esc(tr(m.de, m.en))} ${tr("Stand", "Snapshot")} ${esc(m.retrieved)}.</p>
    <p>${tr("Wiederverwendung nach Beschluss 2011/833/EU und den ESCO-Bedingungen, Abschnitt B. Bei Übernahme wird der Quellenhinweis mit ins Zeugnis geschrieben. Keine Billigung durch die Kommission.", "Reuse under Decision 2011/833/EU and section B of the ESCO conditions. Using ESCO content adds the publication credit to the reference. No endorsement by the Commission.")}</p>
    <p class="small">${esc(m.terms)}</p>
    <p class="small">${tr("Ergänzend, soweit anwendbar", "Additional terms where applicable")} · https://commission.europa.eu/legal-notice_en · https://creativecommons.org/licenses/by/4.0/</p>
    <h3>${tr("MIT-Projekte und Lizenztexte", "MIT projects and licence terms")}</h3>
    <p>${tr("Die Hinweise gelten für die jeweiligen Bestandteile. Die ESCO-Daten haben eigene Bedingungen.", "Notices cover the respective components. Separate terms apply to ESCO data.")}</p>
    ${mit.projects
      .map(
        (p) => `<details><summary>${esc(p.repo)} · MIT</summary>
      <p>${esc(tr(p.de, p.en))}</p><p class="small">https://github.com/${esc(p.repo)}/tree/${esc(p.ref)}</p>
      <pre lang="en">${esc(p.licenseText)}</pre></details>`,
      )
      .join("")}
    <p class="small">${tr("Nur rechtmäßig nutzbare eigene Ergänzungen, Logos und CSV-Daten verwenden. Die App prüft deren Herkunft nicht.", "Use only text, logos and CSV data you are authorised to use. The app does not verify their origin.")}</p>
    </div>`,
    true,
  );
}

function letter() {
  return (
    titlebar("Brief & Unterschrift") +
    `<div class="grid">
    ${input("city", "Ort")}${input("date", "Ausstellungsdatum", false, "date")}
    ${input("signer", "Unterzeichnende Person", true)}
    ${bilingual("position", "Funktion der unterzeichnenden Person")}
    ${input("footer", "Fußzeile (optional)", true)}
    ${
      usesEsco({ ...draft, manualCredit: false })
        ? `<span class="small wide">${tr("ESCO-Quelle wird bei den übernommenen Angaben automatisch genannt.", "An ESCO credit is included automatically for the selected content.")}</span>`
        : tick(
            "manualCredit",
            tr(
              "ESCO-Quelle bei manuell eingefügten ESCO-Texten nennen",
              "Credit ESCO for manually pasted ESCO content",
            ),
          )
    }
    <div class="wide row"><label>Logo (optional, PNG oder JPEG)<input type="file" id="logo" accept="image/png,image/jpeg"></label>${draft.logo ? '<button class="link danger" data-do="removeLogo">Entfernen</button>' : ""}</div>
    ${tick("closing", "Dank und gute Wünsche hinzufügen")}
    ${tick("cover", "Anschreiben beilegen")}
    ${draft.cover ? input("recipient", "Postanschrift einschließlich Name", true, "area") : ""}
    </div>`
  );
}
function renderEditor() {
  $("#steps").innerHTML = stages
    .map(
      (s, i) =>
        `<button data-do="step" data-i="${i}" ${step === i ? 'aria-current="step"' : ""}><b>${i + 1}</b>${s}</button>`,
    )
    .join("");
  $("#fields").innerHTML = [person, jobs, grades, letter][step]();
  $("#stepbar").innerHTML =
    (step === 0
      ? `<button class="link" data-do="${draft.demo ? "csv" : "sample"}">${icon(draft.demo ? "csv" : "doc")}${draft.demo ? "CSV importieren" : "Beispiel laden"}</button>`
      : `<button data-do="step" data-i="${step - 1}">${icon("back")}Zurück</button>`) +
    (step === 3
      ? `<button class="primary" data-do="export">${icon("download")}Exportieren</button>`
      : `<button class="primary" data-do="step" data-i="${step + 1}">Weiter ${["zum Werdegang", "zur Beurteilung", "zum Brief"][step]}${icon("next")}</button>`);
}
function pages() {
  return documents(draft)
    .map(({ en, blocks }) => {
      let html = `<article class="sheet" lang="${en ? "en" : "de"}"><div class="letterhead">${draft.logo ? `<img src="${esc(draft.logo)}" alt="">` : ""}<span>${esc(draft.company) || "…"}</span></div>`;
      for (const [i, b] of blocks.entries()) {
        if (b.type === "sign")
          html += `<div class="sign">${esc(b.line)}<div>${esc(b.name)}<br>${esc(b.position)}</div></div>`;
        else if (b.type === "item")
          html +=
            (blocks[i - 1]?.type === "item" ? "" : "<ul>") +
            "<li>" +
            esc(b.text) +
            "</li>" +
            (blocks[i + 1]?.type === "item" ? "" : "</ul>");
        else if (b.type === "title") html += "<h3>" + esc(b.text) + "</h3>";
        else html += `<p class="${b.type}">${esc(b.text)}</p>`;
      }
      return html + (draft.footer ? `<div class="bottom">${esc(draft.footer)}</div>` : "") + "</article>";
    })
    .join("");
}
function preview() {
  const wrap = $("#papers"),
    y = wrap.scrollTop;
  wrap.innerHTML = pages();
  wrap.scrollTop = y;
  const { errors, warnings } = review(draft),
    n = errors.length + warnings.length;
  $("#review").innerHTML =
    icon(n ? "warn" : "check") + (n ? n + (n === 1 ? " Hinweis" : " Hinweise") : "Keine offenen Hinweise");
  $("#review").classList.toggle("warn", n > 0);
  $("#wordcount").textContent = wrap.innerText.trim().split(/\s+/).length + " Wörter";
}
function render() {
  renderEditor();
  $("#lang").innerHTML = Object.entries({ de: "DE", en: "EN", both: "Beide" })
    .map(([k, v]) => `<button data-do="lang" data-k="${k}" aria-pressed="${draft.lang === k}">${v}</button>`)
    .join("");
  preview();
}
function show(title, html, large = false) {
  modal.classList.toggle("large", large);
  $("#dialogbody").innerHTML =
    `<div class="modalhead"><h2 id="modalHeading">${esc(title)}</h2><button class="square" aria-label="Schließen" data-do="close">${icon("close")}</button></div>${html}<p id="error" role="alert" class="error" hidden></p>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function closeModal() {
  picker = null;
  modal.close();
  records = [];
  $("#dialogbody").replaceChildren();
}
modal.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeModal();
});
function option(action, glyph, title, sub) {
  return `<button data-do="${action}" class="option">${icon(glyph)}<span>${esc(title)}<span class="small">${esc(sub)}</span></span></button>`;
}
function report(exporting) {
  const { errors, warnings } = review(draft);
  const items = (list) => "<ul>" + list.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
  let body = errors.length ? "<h3>Fehlende oder ungültige Angaben</h3>" + items(errors) : "";
  if (warnings.length) body += "<h3>Bitte inhaltlich prüfen</h3>" + items(warnings);
  if (!body && !exporting)
    body =
      "<p>Die geprüften Felder sind ausgefüllt. Es wurden keine Widersprüche durch die eingebauten Regeln erkannt.</p>";
  if (exporting && !errors.length) {
    if (usesEsco(draft))
      body +=
        "<p>Der ESCO-Quellenhinweis wird in jede Zeugnisfassung übernommen. Beim Weiterbearbeiten beibehalten.</p>";
    body +=
      (draft.lang === "both"
        ? "<p>Freie Texte und Aufgaben werden nicht automatisch übersetzt. Beide Sprachfassungen vor dem Export vergleichen.</p>"
        : "") +
      `<p>${draft.demo ? "Dieser Entwurf enthält Beispieldaten. " : ""}${{ de: "Deutsch", en: "Englisch", both: "Deutsch und Englisch" }[draft.lang]}${draft.cover ? " mit Anschreiben" : ""}. Exporte enthalten unverschlüsselte Daten.</p>` +
      option("word", "doc", "Word herunterladen", "Bearbeitbares Dokument im Format .docx") +
      option("print", "print", "Drucken / PDF", "Im Druckdialog als PDF speichern");
  }
  body +=
    '<p class="small">Vor Weitergabe Wortlaut, Tatsachen und Unterschrift prüfen. Die Hinweise ersetzen keine rechtliche Prüfung.</p>';
  if (errors.length)
    body += '<div class="actions"><button class="primary" data-do="close">Weiter bearbeiten</button></div>';
  show(
    errors.length ? "Entwurf vervollständigen" : exporting ? "Zeugnis exportieren" : "Hinweise zum Entwurf",
    body,
  );
}
function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}
function replace(d, changed = false) {
  if (
    dirty &&
    !confirm(
      "Aktuellen Entwurf einschließlich eigener Berufsbilder ersetzen? Ungesicherte Änderungen gehen verloren.",
    )
  )
    return;
  draft = d;
  clearTimeout(toastId);
  $("#toast").hidden = true;
  dirty = changed;
  step = 0;
  $("#printArea")?.remove();
  closeModal();
  render();
  $("#papers").scrollTop = 0;
  window.scrollTo(0, 0);
}
let picker = null;
const tr = (de, en) => (draft.lang === "en" ? en : de);
function bilingualLabel(row, always = false) {
  const values = draft.lang === "en" ? [row.en, row.de] : [row.de, row.en];
  const [a, b] = values.map((x) => esc(x || ""));
  return (
    (a || b) +
    ((always || draft.lang === "both") && b && a && a !== b ? `<span class="translation">${b}</span>` : "")
  );
}
function sourceName(item) {
  return item.source === "esco"
    ? "ESCO · " + item.row.code
    : item.source === "saved"
      ? tr("Eigener Entwurf", "Saved in draft")
      : tr(catalogue.sectors[item.row.sector].de, catalogue.sectors[item.row.sector].en);
}
function library(i, back = false) {
  if (!back) picker = { i, query: "", scope: "all", includeTasks: false, limit: 30 };
  const scopes = [
    ["all", tr("Alle Berufsbilder", "All profiles")],
    ["curated", tr("Eigene Muster", "Original profiles") + " · " + catalogue.roles.length],
    ["esco", "ESCO · " + esco.roles.length.toLocaleString(tr("de-DE", "en-GB"))],
    ["saved", tr("Im Entwurf gemerkt", "Saved in draft") + " · " + draft.library.length],
    ...Object.entries(catalogue.sectors).map(([id, x]) => ["sector-" + id, tr(x.de, x.en)]),
  ];
  show(
    tr("Berufsbilder und Tätigkeiten", "Job profiles and duties"),
    `<div class="catalogue">
    <div class="filters"><label>${tr("Beruf suchen · DE / EN", "Search jobs · DE / EN")}
    <input autofocus id="roleQ" type="search" autocomplete="off" maxlength="160" placeholder="${tr("z. B. Einkauf, ERP, software engineer", "e.g. purchasing, ERP, Softwareentwicklung")}" value="${esc(picker.query)}"></label>
    <label>${tr("Quelle oder Bereich", "Source or sector")}<select id="scope">${scopes.map(([k, label]) => `<option value="${k}" ${k === picker.scope ? "selected" : ""}>${esc(label)}</option>`).join("")}</select></label></div>
    <div class="row find-tools"><label class="choice"><input type="checkbox" id="searchTasks" ${picker.includeTasks ? "checked" : ""}>${tr("Auch Aufgaben und Wissen durchsuchen", "Include duties and knowledge")}</label>
    <span class="small" role="status" id="matchCount"></span></div>
    <div class="matches" id="matches" aria-label="${tr("Berufsbilder", "Job profiles")}"></div>
    <div class="catalogue-info"><span>${tr("Nur tatsächlich ausgeübte Tätigkeiten übernehmen.", "Select only work actually performed.")}</span>
    <small lang="en">${esc(esco.meta.credit)}</small></div></div>`,
    true,
  );
  showMatches();
  $("#roleQ").focus({ preventScroll: true });
  if (back) $("#matches").scrollTop = picker.scroll || 0;
}
function showMatches(reset = false) {
  if (reset) picker.limit = 30;
  picker.query = $("#roleQ").value;
  picker.scope = $("#scope").value;
  picker.includeTasks = $("#searchTasks").checked;
  picker.matches = findProfiles(draft, picker.query, picker.scope, picker.includeTasks);
  const hits = picker.matches;
  $("#matchCount").textContent =
    hits.length.toLocaleString(draft.lang === "en" ? "en-GB" : "de-DE") +
    tr(" Treffer", hits.length === 1 ? " match" : " matches");
  const list = $("#matches");
  list.innerHTML =
    hits
      .slice(0, picker.limit)
      .map((item, n) => {
        const row = item.source === "saved" ? { de: item.row.role, en: item.row.roleEn } : item.row;
        return `<button class="match" data-do="profile" data-n="${n}" data-source="${item.source}">
      <span class="match-name">${bilingualLabel(row, true)}</span>
      <span class="byline">${esc(sourceName(item))}</span>${icon("next")}</button>`;
      })
      .join("") +
      (hits.length > picker.limit
        ? `<button class="more" data-do="more">${tr("Weitere Treffer", "Show more")} · ${Math.min(30, hits.length - picker.limit)}</button>`
        : "") ||
    `<p class="empty-state">${tr("Kein Treffer. Kürzeren Suchbegriff, anderen Bereich oder die Suche in Aufgaben versuchen.", "No matches. Try a shorter term, a different sector or a search including duties.")}</p>`;
  if (reset) list.scrollTop = 0;
}

function profileDetail(index) {
  const { source, row } = picker.matches[index],
    j = draft.jobs[picker.i];
  picker.scroll = $("#matches").scrollTop;
  const p = (picker.profile = asProfile(row, source));
  const fromESCO = source === "esco" || Boolean(p.refs?.length);
  const training = draft.kind === "training";
  const list = p.tasks.map((t, i) => ({ t, i }));
  const knowledge = list.filter((x) => x.t.kind === "knowledge");
  const actions = list.filter((x) => x.t.kind !== "knowledge");
  const group = (title, entries) => {
    if (!entries.length) return "";
    if (source === "esco")
      entries.sort((a, b) => tr(a.t.de, a.t.en).localeCompare(tr(b.t.de, b.t.en), tr("de", "en")));
    return `<section class="task-group"><h3>${esc(title)} <span class="small">· ${entries.length}</span></h3>
      ${entries
        .map(
          ({ t, i }) => `<label class="pick-row">
      <input type="checkbox" data-task="${i}" data-kind="${t.kind || "skill"}">
      <span>${bilingualLabel(t, true)}${!t.de || !t.en ? `<span class="missing">${tr("Übersetzung fehlt", "Translation missing")}</span>` : ""}</span></label>`,
        )
        .join("")}</section>`;
  };
  const rolesMissing = !j.role.trim() && !j.roleEn.trim();
  const canReplace = j.tasks.trim() || j.tasksEn.trim();
  show(
    tr("Auswahl für Station ", "Selection for position ") + (picker.i + 1),
    `<div class="catalogue"><div class="profile-top">
      <button class="link" data-do="returnLibrary">${icon("back")}${tr("Zur Suche", "Back to search")}</button>
      <span class="byline">${esc(sourceName(picker.matches[index]))}</span></div>
    <h3 class="profile-name">${bilingualLabel(p, true)}</h3>
    <label class="choice"><input type="checkbox" id="takeTitle" ${rolesMissing ? "checked" : ""}>${rolesMissing ? tr("Bezeichnung übernehmen", "Use job title") : tr("Bisherige Funktion in beiden Sprachen ersetzen", "Replace the current job title in both languages")}</label>
    ${
      source === "esco"
        ? `<div id="proposedTitle" ${rolesMissing ? "" : "hidden"}>
      <div class="title-inputs">
       <label>${tr("Funktion", "Job title")} · DE<input id="proposedDE" lang="de" autocomplete="off" maxlength="240" value="${esc(p.de)}"></label>
       <label>${tr("Funktion", "Job title")} · EN<input id="proposedEN" lang="en" autocomplete="off" maxlength="240" value="${esc(p.en.replace(/^[a-z]/, (x) => x.toUpperCase()))}"></label>
      </div>
      <span class="small">${tr("Die tatsächliche Funktion eintragen. Sammelbezeichnungen und Übersetzung prüfen.", "Use the actual job title. Check generic labels and translations.")}</span>
    </div>`
        : ""
    }
    <p class="directions">${tr("Nur ausgeübte Aufgaben auswählen. Beide Sprachen bleiben einzeln bearbeitbar.", "Choose only duties actually performed. Both languages remain editable.")}</p>
    ${source === "esco" ? `<input type="search" id="taskQ" maxlength="160" autocomplete="off" aria-label="${tr("Liste durchsuchen", "Search this list")}" placeholder="${tr("Liste filtern · DE / EN", "Filter list · DE / EN")}">` : ""}
    <div class="task-list" id="taskList">
    <p class="empty-state" id="noTasks" hidden>${tr("Keine passende Aufgabe. Suchbegriff ändern.", "No duties found. Try a different term.")}</p>
     ${
       source === "esco"
         ? group(
             tr("Typische Tätigkeiten", "Core skills"),
             actions.filter((x) => x.t.relation === "essential"),
           ) +
           group(
             tr("Weitere mögliche Tätigkeiten", "Other possible skills"),
             actions.filter((x) => x.t.relation === "optional"),
           )
         : group(tr("Tätigkeiten", "Duties"), actions)
     }
     ${training ? group(tr("Fachwissen · zu erworbenen Kenntnissen hinzufügen", "Knowledge · add to skills acquired"), knowledge) : ""}
     ${!training && knowledge.length ? `<p class="small">${knowledge.length} ${knowledge.length === 1 ? tr("Wissensgebiet ist im Ausbildungszeugnis wählbar.", "knowledge topic is available in training certificates.") : tr("Wissensgebiete sind im Ausbildungszeugnis wählbar.", "knowledge topics are available in training certificates.")}</p>` : ""}
     ${source === "esco" ? `<details class="meta"><summary>${tr("Originalbezeichnungen und ESCO-Kennungen", "Original labels and ESCO identifiers")}</summary><p>${esc(esco.meta.prefix + p.ref)}</p><ul>${p.tasks.map((t) => `<li>${esc(t.original.de)} · ${esc(t.original.en)}<br>${esc(esco.meta.prefix + t.ref)}</li>`).join("")}</ul></details>` : ""}
    </div>
    <div class="pick-summary">
      ${fromESCO ? `<small>${tr("ESCO-Auswahl mit Quellenhinweis im Zeugnis. Wortlaut prüfen.", "Selections from ESCO include a credit in the reference. Review the wording.")}</small>` : ""}
      <div class="pick-actions">
        <span id="counts" class="small" role="status"></span>
        ${canReplace ? `<button data-do="replaceTasks">${tr("Aufgaben ersetzen", "Replace duties")}</button>` : ""}
        <button data-do="applyRole" class="primary">${canReplace ? tr("Ergänzen", "Append") : tr("Übernehmen", "Apply selection")}</button>
      </div>
    </div></div>`,
    true,
  );
  updateSelection();
}
function filterTasks() {
  const words = searchTerms($("#taskQ").value);
  let n = 0;
  for (const input of document.querySelectorAll("#taskList [data-task]")) {
    const t = picker.profile.tasks[Number(input.dataset.task)];
    const visible = containsTerms(fold([t.de, t.en, t.original?.de, t.original?.en].join(" ")), words);
    input.closest("label").hidden = !visible;
    if (visible) n++;
  }
  for (const section of document.querySelectorAll("#taskList .task-group")) {
    const total = section.querySelectorAll("label").length;
    const visible = section.querySelectorAll("label:not([hidden])").length;
    section.hidden = !visible;
    section.querySelector("h3 .small").textContent =
      "· " + (visible === total ? total : visible + " / " + total);
  }
  $("#noTasks").hidden = n > 0;
  $("#taskList").scrollTop = 0;
}
function updateSelection() {
  const title = $("#takeTitle").checked;
  if ($("#proposedTitle")) $("#proposedTitle").hidden = !title;
  const checked = [...document.querySelectorAll("[data-task]:checked")];
  const n = checked.filter((t) => t.dataset.kind === "skill").length;
  const knowledge = checked.length - n;
  $("#counts").textContent =
    n +
    (n === 1 ? tr(" Aufgabe", " duty") : tr(" Aufgaben", " duties")) +
    (knowledge
      ? " · " +
        knowledge +
        (knowledge === 1
          ? tr(" Wissensgebiet", " knowledge topic")
          : tr(" Wissensgebiete", " knowledge topics"))
      : "");
  const replace = $('[data-do="replaceTasks"]');
  if (replace) replace.disabled = !n;
  $('[data-do="applyRole"]').disabled = !checked.length && !$("#takeTitle").checked;
}
function selectedProfile(replace) {
  const { i, profile: p } = picker,
    j = draft.jobs[i];
  const title = $("#takeTitle").checked;
  const edited =
    title && p.source === "esco"
      ? { ...p, de: $("#proposedDE").value.trim(), en: $("#proposedEN").value.trim() }
      : p;
  if (title && p.source === "esco" && (!edited.de || !edited.en))
    throw Error(
      tr(
        "Bitte beide Funktionsbezeichnungen ergänzen oder die Übernahme abwählen.",
        "Complete both job titles or deselect the option to apply them.",
      ),
    );
  if (
    (replace || (title && (j.role || j.roleEn))) &&
    !confirm(
      tr(
        "Die gewählten Felder in beiden Sprachen ersetzen? Andere Stationen bleiben erhalten.",
        "Replace the selected fields in both languages? Other positions will be kept.",
      ),
    )
  )
    return false;
  const selected = [...document.querySelectorAll("[data-task]:checked")].map((x) => Number(x.dataset.task));
  applyProfile(draft, i, edited, selected, { title, replace });
  closeModal();
  notify(
    tr(
      "Auswahl übernommen. Beide Sprachfassungen prüfen.",
      "Selection applied. Check both language versions.",
    ),
  );
  return true;
}

function csvDialog() {
  show(
    "Person aus CSV übernehmen",
    `<p>Wähle eine lokale UTF-8-Datei mit Semikolon, Komma oder Tabulator. „Name“ oder „Vorname“ und „Nachname“ sind erforderlich.</p>
    <p class="small">Optional sind Unternehmen, Beginn, Ende, Funktion, Aufgaben, Funktion_EN und Aufgaben_EN. Daten als TT.MM.JJJJ oder JJJJ-MM-TT angeben.</p>
    <button class="link" data-do="csvDemo">${icon("download")}Beispiel-CSV herunterladen</button>
    <label>CSV-Datei<input type="file" id="csvInput" accept=".csv,text/csv,.tsv"></label>
    <div id="csvOptions"></div>`,
  );
}
function fileDialog() {
  show(
    "Entwurf & Daten",
    option("save", "lock", "Entwurf verschlüsselt sichern", "Enthält alle Eingaben und eigene Berufsbilder") +
      option("open", "folder", "Entwurf öffnen", "Lokale Datei mit der Endung .zgn") +
      option("csv", "csv", "Person aus CSV übernehmen", "Neue Akte ohne Bewertungen beginnen") +
      option("sample", "user", "Beispiel laden", "Fiktive Angaben zum Ausprobieren") +
      option(
        "clear",
        "trash",
        "Arbeitsdaten leeren",
        "Entwurf und eigene Berufsbilder aus der Ansicht entfernen",
      ),
  );
}
function passwordDialog(save) {
  if (!crypto.subtle) throw Error("Zum Öffnen und Speichern ist Web Crypto erforderlich.");
  show(
    save ? "Verschlüsselt sichern" : "Entwurf öffnen",
    (save
      ? "<p>Eine lokale Datei enthält alle Entwurfsfelder, auch ausgeblendete Sprachfassungen und Bewertungen. Das Passwort kann nicht zurückgesetzt werden.</p>"
      : '<label>Verschlüsselte Datei<input type="file" id="encrypted" accept=".zgn"></label>') +
      `<label>Passwort${save ? " (mindestens 12 Zeichen)" : ""}<input id="pw" autocomplete="off" type="password"></label>` +
      (save ? '<label>Passwort wiederholen<input id="pw2" type="password" autocomplete="off"></label>' : "") +
      `<div class="actions"><button class="primary" data-do="${save ? "encrypt" : "decrypt"}">${save ? "Datei sichern" : "Öffnen"}</button></div>`,
  );
}
async function loadImage(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  if (!img.naturalWidth || !img.naturalHeight) throw Error("Bild ist leer.");
  return img;
}
function showError(e) {
  const box = $("#error");
  if (modal.open && box) {
    box.textContent = e.message;
    box.hidden = false;
  } else notify(e.message);
}
function goTo(i) {
  step = i;
  renderEditor();
  if ($(".editor").getBoundingClientRect().top < 0) $(".editor").scrollIntoView();
  $("#currentTitle").focus({ preventScroll: true });
}
async function action(btn) {
  const { do: cmd, k } = btn.dataset,
    i = Number(btn.dataset.i);
  switch (cmd) {
    case "step":
      goTo(i);
      return;
    case "close":
      closeModal();
      return;
    case "new":
      replace(blank());
      return;
    case "clear":
      if (!confirm("Alle Arbeitsdaten in diesem Tab leeren? Bereits gespeicherte Dateien bleiben erhalten."))
        return;
      dirty = false;
      replace(blank());
      notify("Arbeitsdaten geleert.");
      return;
    case "sample":
      replace(sample());
      return;
    case "files":
      fileDialog();
      return;
    case "csv":
      csvDialog();
      return;
    case "csvDemo":
      download(
        new Blob(
          [
            '\ufeffName;Unternehmen;Beginn;Ende;Funktion;Aufgaben;Funktion_EN;Aufgaben_EN\r\nAlex Winter;Beispielfirma;01.03.2023;31.10.2026;Einkauf;"Angebote vergleichen; Bestellungen verfolgen";Procurement;Comparing quotes and tracking orders\r\nMika Sommer;Beispielfirma;01.04.2024;;Softwareentwicklung;Testplanung;Software development;Planning tests\r\n',
          ],
          { type: "text/csv;charset=utf-8" },
        ),
        "Beispiel.csv",
      );
      return;
    case "takeCSV": {
      const row = records[Number($("#person").value)];
      if (!row) throw Error("Eine Person wählen.");
      replace({ ...blank(), ...row }, true);
      return;
    }
    case "save":
      passwordDialog(true);
      return;
    case "open":
      passwordDialog(false);
      return;
    case "encrypt": {
      const pw = $("#pw").value;
      if (pw !== $("#pw2").value) throw Error("Die Passwörter stimmen nicht überein.");
      const box = await seal(draft, pw);
      if (!btn.isConnected) return;
      download(new Blob([box], { type: "application/octet-stream" }), "Entwurf.zgn");
      closeModal();
      notify("Download gestartet. Datei vor dem Schließen prüfen.");
      return;
    }
    case "decrypt": {
      const file = $("#encrypted").files[0],
        pw = $("#pw").value;
      if (!file || file.size > 4500000) throw Error("Eine Entwurfsdatei bis 4,5 MB wählen.");
      const opened = await unseal(
        await file.text(),
        pw,
        () =>
          btn.isConnected &&
          confirm(
            "Der Wortlaut weicht vom gespeicherten Stand ab. Zum Beispiel kann sich der Katalog geändert haben. Die Eingaben mit neuen Formulierungen öffnen? Die ursprüngliche Datei bleibt unverändert.",
          ),
      );
      if (opened.logo) await loadImage(opened.logo);
      if (btn.isConnected) replace(opened);
      return;
    }
    case "export":
      report(true);
      return;
    case "review":
      report(false);
      return;
    case "expand":
      show("Dokumentvorschau", '<div class="pages">' + pages() + "</div>", true);
      return;
    case "word": {
      const image = draft.logo ? await loadImage(draft.logo) : null;
      if (!btn.isConnected) return;
      download(word(draft, image), "Zeugnis.docx");
      closeModal();
      return;
    }
    case "print":
      closeModal();
      window.print();
      return;
    case "about":
      show(
        "Datenschutz und Hinweise",
        "<p>Diese Datei arbeitet ohne Backend, KI-Dienst oder automatische Speicherung. Änderungen gelten im aktuellen Tab. Eigene Berufsbilder gehören zum Entwurf.</p><p>Unter „Datei“ lässt sich der Entwurf verschlüsselt sichern oder der Tab leeren. Bereits gespeicherte Dateien, Druckaufträge und Browser-Sicherungen musst du separat verwalten.</p><p>Die Mustertexte sind eigene Entwürfe. Die Prüfung deckt ausgewählte Eingabefehler, Notenabstände und mögliche Unklarheiten ab. Sie bewertet keine Person und erteilt keine Freigabe.</p>",
      );
      return;
    case "lang":
      draft.lang = k;
      break;
    case "add":
      if (draft.jobs.length >= 50) throw Error("Maximal 50 Stationen.");
      draft.jobs.push(emptyJob());
      break;
    case "remove":
      if (!confirm("Diese Station mit ihren Tätigkeiten entfernen?")) return;
      draft.jobs.splice(i, 1);
      break;
    case "library":
      library(i);
      return;
    case "extras":
      pickCriteria();
      return;
    case "useExtras":
      if (!useExtras()) return;
      break;
    case "wording":
      compareWording(k);
      return;
    case "chooseWording":
      draft.alternatives = draft.alternatives.filter((x) => x !== k);
      if (i) draft.alternatives.push(k);
      closeModal();
      break;
    case "more": {
      const index = picker.limit;
      picker.limit += 30;
      showMatches();
      $('#matches [data-n="' + index + '"]')?.focus();
      return;
    }
    case "profile":
      profileDetail(Number(btn.dataset.n));
      return;
    case "returnLibrary":
      library(picker.i, true);
      return;
    case "credits":
      credits();
      return;
    case "replaceTasks":
    case "applyRole":
      if (!selectedProfile(cmd === "replaceTasks")) return;
      break;
    case "remember": {
      const { role, tasks, roleEn, tasksEn } = draft.jobs[i];
      if (!((role.trim() && tasks.trim()) || (roleEn.trim() && tasksEn.trim())))
        throw Error("Funktion und Aufgaben ergänzen.");
      if (draft.library.length >= 100) throw Error("Maximal 100 eigene Berufsbilder.");
      draft.library.push({ role, tasks, roleEn, tasksEn, esco: [...draft.jobs[i].esco] });
      notify("Im Entwurf gemerkt.");
      break;
    }
    case "grade":
      draft.grades[k] = draft.grades[k] === i ? 0 : i;
      dirty = true;
      btn.closest(".score").querySelector(".wording").disabled = !draft.grades[k];
      btn.parentElement
        .querySelectorAll("button")
        .forEach((el) => el.setAttribute("aria-pressed", String(Number(el.dataset.i) === draft.grades[k])));
      preview();
      return;
    case "clearGrades":
      if (!confirm("Alle Noten aus diesem Entwurf entfernen?")) return;
      for (const key in draft.grades) draft.grades[key] = 0;
      draft.alternatives = [];
      break;
    case "removeLogo":
      draft.logo = "";
      break;
    default:
      return;
  }
  dirty = true;
  render();
  if (cmd === "chooseWording")
    document.querySelector('[data-do="wording"][data-k="' + k + '"]')?.focus({ preventScroll: true });
  if (cmd === "useExtras") $('[data-do="extras"]')?.focus({ preventScroll: true });
  if (cmd === "add") $("#fields .station:last-of-type input")?.focus();
}
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-do]");
  if (!btn) return;
  const wait = ["encrypt", "decrypt", "word"].includes(btn.dataset.do);
  if (wait) btn.disabled = true;
  try {
    await action(btn);
  } catch (err) {
    showError(err);
  } finally {
    if (wait) btn.disabled = false;
  }
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (["roleQ", "scope", "searchTasks"].includes(t.id)) return showMatches(true);
  if (t.id === "taskQ") return filterTasks();
  if (t.matches("#criterionQ,[data-extra]")) return filterCriteria();
  if (t.matches("#takeTitle,[data-task]")) return updateSelection();
  const path = t.dataset.field;
  if (!path) return;
  const v = t.type === "checkbox" ? t.checked : t.value;
  const [k, i, a] = path.split(".");
  if (k === "jobs") draft.jobs[Number(i)][a] = v;
  else draft[k] = v;
  dirty = true;
  if (["kind", "qualified", "lead", "cover"].includes(k)) {
    renderEditor();
    document.querySelector('[data-field="' + k + '"]')?.focus({ preventScroll: true });
  }
  preview();
});
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.type !== "file") return;
  const f = t.files[0];
  try {
    if (t.id === "csvInput") {
      records = [];
      $("#csvOptions").replaceChildren();
      $("#error").hidden = true;
      if (!f) return;
      if (f.size > 2000000) throw Error("Maximal 2 MB pro CSV-Datei.");
      const parsed = parseCSV(new TextDecoder("utf-8", { fatal: true }).decode(await f.arrayBuffer()));
      if (!t.isConnected || t.files[0] !== f) return;
      records = parsed;
      $("#csvOptions").innerHTML =
        `<label>Person wählen<select id="person">${records.map((p, i) => `<option value="${i}">${i + 1} · ${esc(p.name)} · ${esc(p.company)}</option>`).join("")}</select></label><div class="actions"><button data-do="takeCSV" class="primary">Übernehmen</button></div>`;
    } else if (t.id === "logo" && f) {
      if (f.size > 1000000 || !["image/png", "image/jpeg"].includes(f.type))
        throw Error("Bitte PNG oder JPEG bis 1 MB wählen.");
      const bytes = new Uint8Array(await f.arrayBuffer());
      const prefix = f.type === "image/png" ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
      if (!prefix.every((v, i) => bytes[i] === v)) throw Error("Unpassendes Logoformat.");
      const src = "data:" + f.type + ";base64," + to64(bytes);
      const image = await loadImage(src);
      if (image.naturalWidth * image.naturalHeight > 16000000)
        throw Error("Bitte ein kleineres Logo wählen.");
      if (t.isConnected && t.files[0] === f) {
        draft.logo = src;
        dirty = true;
        render();
      }
    }
  } catch (err) {
    showError(err);
  }
});
window.addEventListener("beforeprint", () => {
  $("#printArea")?.remove();
  const area = document.createElement("div");
  area.id = "printArea";
  if (review(draft).errors.length)
    area.textContent = "Entwurf unvollständig. Bitte Hinweise im Zeugnisgenerator prüfen.";
  else area.innerHTML = pages();
  document.body.appendChild(area);
});
window.addEventListener("afterprint", () => $("#printArea")?.remove());
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
render();
