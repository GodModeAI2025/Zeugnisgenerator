"use strict";
// Projektentwürfe mit KI-Unterstützung und gebräuchlichen Zeugnisformeln. Herkunft siehe docs/NUTZUNG.md.
const TYPES = {
  end: ["Arbeitszeugnis", "Employment reference"],
  interim: ["Zwischenzeugnis", "Interim reference"],
  training: ["Ausbildungszeugnis", "Vocational training certificate"],
  internship: ["Praktikumszeugnis", "Internship certificate"],
};

const catalogue = JSON.parse(document.getElementById("catalog").textContent);
const ROLES = catalogue.roles.map((r) => [r.de, r.en, r.tasks.map((t) => [t.de, t.en])]);
const CRITERIA = Object.fromEntries(catalogue.criteria.map((c) => [c.id, c.label]));
const LEVELS = ["", ...catalogue.grades.map((g) => g.label)];
const mit = JSON.parse(document.getElementById("mit").textContent);
const esco = JSON.parse(document.getElementById("esco").textContent);
const BY_ID = Object.fromEntries(catalogue.criteria.map((c) => [c.id, c]));
const initialGrades = () => Object.fromEntries(catalogue.criteria.map(({ id }) => [id, 0]));
const extraIds = catalogue.criteria.filter((c) => c.optional).map((c) => c.id);
const criterionOrder = [
  "knowledge",
  "method",
  "quality",
  ...extraIds.filter((k) => !BY_ID[k].leadOnly),
  "leadership",
  ...extraIds.filter((k) => BY_ID[k].leadOnly),
  "conduct",
  "total",
];
const sourceIds = new Set([
  ...esco.roles.map((r) => "occupation/" + r.id),
  ...esco.skills.map((s) => "skill/" + s.id),
]);
const mergeUnique = (a, b) => [...new Set([...a, ...b])];
const active = (d) =>
  d.qualified
    ? criterionOrder.filter(
        (k) => (!BY_ID[k].leadOnly || d.lead) && (!BY_ID[k].optional || d.extra.includes(k)),
      )
    : [];
function wording(d, k, en, alternative = d.alternatives.includes(k), grade = d.grades[k]) {
  const v = BY_ID[k].variants[grade - 1];
  if (!v) return "";
  const template = (alternative ? v.alternative : v)[en ? "en" : "de"];
  const name = d.name.trim() || "…",
    pronoun = { he: ["Er", "He"], she: ["Sie", "She"], name: [name, name] }[d.pronoun][en];
  return template
    .replace(/\[([^/\]]+)\/([^\]]+)\]/g, (_, a, b) => (d.kind === "interim" ? a : b))
    .replace(/~/g, (_, offset) => (offset === 0 || d.pronoun === "name" ? pronoun : pronoun.toLowerCase()));
}
function usesEsco(d) {
  return (
    d.manualCredit ||
    d.jobs.some((j) => j.esco?.length) ||
    (d.kind === "training" && d.trainingSources.length > 0)
  );
}
function publicationCredit(en) {
  const m = esco.meta;
  return (
    m.publication +
    " " +
    m.rights +
    " · ESCO " +
    m.version +
    " · " +
    (en ? "Adapted selection" : "Bearbeiteter Auszug") +
    " · https://esco.ec.europa.eu"
  );
}

// Keep the original text intact when adding tasks and avoid duplicate lines on repeated selection.
function appendLines(text, additions) {
  const normal = (t) => t.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  const seen = new Set(lines(text).map(normal));
  let next = text;
  for (const item of additions) {
    const key = normal(item);
    if (!key || seen.has(key)) continue;
    next += (next && !/[\n\r]$/.test(next) ? "\n" : "") + item;
    seen.add(key);
  }
  return next;
}
function asProfile(row, source) {
  if (source === "esco") {
    const tasks = [];
    for (const relation of ["essential", "optional"])
      for (const index of row[relation]) {
        const t = esco.skills[index];
        tasks.push({
          de: t.duty?.de ?? t.de,
          en: t.duty?.en ?? t.en,
          original: t,
          kind: t.kind,
          relation,
          ref: "skill/" + t.id,
        });
      }
    return { de: row.de, en: row.en, tasks, source, ref: "occupation/" + row.id, code: row.code };
  }
  if (source === "saved") {
    const a = lines(row.tasks),
      b = lines(row.tasksEn);
    return {
      de: row.role,
      en: row.roleEn,
      source,
      refs: row.esco,
      tasks: Array.from({ length: Math.max(a.length, b.length) }, (_, i) => ({
        de: a[i] || "",
        en: b[i] || "",
      })),
    };
  }
  return { ...row, source };
}
function applyProfile(d, i, profile, selected, { title = false, replace = false } = {}) {
  const j = d.jobs[i],
    picked = profile.tasks.filter((_, index) => selected.includes(index));
  const knowledge = picked.filter((t) => t.kind === "knowledge"),
    tasks = picked.filter((t) => t.kind !== "knowledge");
  if (!j || (!title && !picked.length) || (knowledge.length && d.kind !== "training"))
    throw Error("Funktion, ausgeübte Tätigkeiten oder erworbene Kenntnisse auswählen.");
  // A partial edit may still be an adaptation. Keep provenance until the corresponding text is replaced.
  const next = { ...j },
    replaceTasks = replace && tasks.length > 0;
  let refs = j.esco.filter((x) => (x.startsWith("occupation/") ? !title : !replaceTasks));
  if (title) {
    next.role = profile.de;
    next.roleEn = profile.en;
    if (profile.ref) refs.push(profile.ref);
  }
  const training = {};
  for (const en of [0, 1]) {
    const lang = en ? "en" : "de",
      key = en ? "tasksEn" : "tasks",
      sk = en ? "skillsEn" : "skills";
    if (tasks.length)
      next[key] = appendLines(
        replaceTasks ? "" : j[key],
        tasks.map((t) => t[lang]),
      );
    if (knowledge.length)
      training[sk] = appendLines(
        d[sk],
        knowledge.map((t) => t[lang]),
      );
  }
  // Saved profiles may contain edited lines. Retain the complete attribution on any reuse.
  next.esco = mergeUnique(refs, [...(profile.refs || []), ...tasks.map((t) => t.ref).filter(Boolean)]);
  const allTraining = mergeUnique(
    d.trainingSources,
    knowledge.map((t) => t.ref),
  );
  if (
    [next.tasks, next.tasksEn, ...Object.values(training)].some((x) => x.length > 16000) ||
    next.esco.length > 2000 ||
    allTraining.length > 2000
  )
    throw Error("Zu viele Einträge. Bitte die Auswahl verkleinern.");
  Object.assign(j, next);
  Object.assign(d, training, { trainingSources: allTraining });
}

function fold(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\d+#]+/gu, " ")
    .trim();
}
function searchTerms(value) {
  return [...new Set(fold(value).split(" ").filter(Boolean))].map((w) => [w, w.replace(/([aou])e/g, "$1")]);
}
function containsTerms(hay, terms) {
  return terms.every(([term, other]) => hay.includes(term) || hay.includes(other));
}
const profileIndexes = new Map();
const indexedSkills = [];
function skillText(index) {
  if (indexedSkills[index] === undefined) {
    const t = esco.skills[index];
    indexedSkills[index] = fold([t.de, t.en, t.duty?.de, t.duty?.en].join(" "));
  }
  return indexedSkills[index];
}
function makeIndex(row, source, n) {
  const a = source === "saved" ? row.role : row.de,
    b = source === "saved" ? row.roleEn : row.en;
  const aliases =
    source === "esco"
      ? [row.code, ...row.aliasesDe, ...row.aliasesEn]
      : source === "saved"
        ? []
        : [...row.aliases, ...Object.values(catalogue.sectors[row.sector])];
  const terms = [a, b, ...aliases].map(fold);
  return { source, n, row, titles: terms.slice(0, 2), terms, search: terms.join(" "), tasks: null };
}
function taskIndex(item) {
  if (item.tasks === null) {
    const { row, source } = item;
    item.tasks =
      source === "saved"
        ? fold(row.tasks + " " + row.tasksEn)
        : source === "esco"
          ? [...row.essential, ...row.optional].map(skillText).join(" ")
          : row.tasks.map((x) => fold(x.de + " " + x.en)).join(" ");
  }
  return item.tasks;
}
function findProfiles(d, query, scope, includeTasks = false) {
  const q = fold(query),
    words = searchTerms(query),
    results = [];
  for (const source of ["saved", "curated", "esco"]) {
    if (!["all", source].includes(scope) && !(source === "curated" && scope.startsWith("sector-"))) continue;
    if (source !== "saved" && !profileIndexes.has(source)) {
      const rows = source === "esco" ? esco.roles : catalogue.roles;
      profileIndexes.set(
        source,
        rows.map((row, n) => makeIndex(row, source, n)),
      );
    }
    // Never cache personal entries from a draft.
    const entries =
      source === "saved" ? d.library.map((row, n) => makeIndex(row, source, n)) : profileIndexes.get(source);
    for (const item of entries) {
      if (scope.startsWith("sector-") && item.row.sector !== scope.slice(7)) continue;
      let rank = 0;
      if (q) {
        if (item.titles.includes(q)) rank = 0;
        else if (item.terms.includes(q)) rank = 1;
        else if (item.titles.some((v) => v.startsWith(q))) rank = 2;
        else if (item.search.includes(q)) rank = 3;
        else if (containsTerms(item.search, words)) rank = 4;
        else if (includeTasks && containsTerms(item.search + " " + taskIndex(item), words)) rank = 5;
        else continue;
      }
      results.push({ item, rank });
    }
  }
  return results.sort((a, b) => a.rank - b.rank).map((x) => x.item);
}
function criterionTerms(id) {
  const c = BY_ID[id];
  const headings = Object.values(mit.topics)
    .flat()
    .filter((x) => x.to === id)
    .flatMap((x) => [x.label || "", (x.key || "").replace(/Variants$/, "")]);
  return fold([c.label, c.en, ...Object.values(catalogue.groups[c.group]), ...headings].join(" "));
}

const GROUPS = {
  neutral: "dem Team",
  plain: "Kollegen",
  pair: "Kolleginnen und Kollegen",
  star: "Kolleg*innen",
  colon: "Kolleg:innen",
};
function emptyJob() {
  return { role: "", roleEn: "", from: "", to: "", tasks: "", tasksEn: "", esco: [] };
}
function blank() {
  return {
    schema: 2,
    extra: [],
    alternatives: [],
    trainingSources: [],
    manualCredit: false,
    demo: false,
    kind: "end",
    lang: "de",
    name: "",
    company: "",
    pronoun: "name",
    gender: "neutral",
    qualified: true,
    jobs: [emptyJob()],
    grades: initialGrades(),
    lead: false,
    reason: "",
    reasonEn: "",
    goal: "",
    goalEn: "",
    skills: "",
    skillsEn: "",
    notes: "",
    notesEn: "",
    city: "",
    date: "",
    signer: "",
    position: "",
    positionEn: "",
    footer: "",
    logo: "",
    closing: false,
    cover: false,
    recipient: "",
    library: [],
  };
}
function fromRole(r) {
  return {
    esco: [],
    role: r[0],
    roleEn: r[1],
    tasks: r[2].map((a) => a[0]).join("\n"),
    tasksEn: r[2].map((a) => a[1]).join("\n"),
  };
}
function sample() {
  return {
    ...blank(),
    demo: true,
    name: "Mira Bergmann",
    company: "Nordlicht Systeme GmbH",
    pronoun: "she",
    jobs: [
      {
        ...fromRole(ROLES[0]),
        role: "Projektmanagerin",
        roleEn: "Project Manager",
        from: "2022-04-01",
        to: "2026-11-30",
      },
    ],
    grades: { ...initialGrades(), knowledge: 2, method: 1, quality: 2, leadership: 0, conduct: 1, total: 2 },
    closing: true,
    city: "Hamburg",
    date: "2026-11-30",
    signer: "Jonas Feld",
    position: "Leitung Personal",
    positionEn: "Head of HR",
    footer: "Nordlicht Systeme GmbH · Hamburg",
  };
}
const langs = (d) => (d.lang === "both" ? [0, 1] : [d.lang === "en" ? 1 : 0]);
const lines = (t) =>
  t
    .split(/\r\n?|\n/)
    .map((x) => x.trim())
    .filter(Boolean);
const field = (o, k, en) => o[k + (en ? "En" : "")].trim();
const dateText = (iso, en) =>
  iso
    ? new Date(iso + "T12:00:00Z").toLocaleDateString(en ? "en-GB" : "de-DE", {
        timeZone: "UTC",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "…";
function assessment(d, en) {
  const who = d.name.trim() || "…",
    now = d.kind === "interim";
  const pro = { he: ["Er", "He"], she: ["Sie", "She"], name: [who, who] }[d.pronoun][en];
  const tense = (t) => t.replace(/\[([^/\]]+)\/([^\]]+)\]/g, (_, a, b) => (now ? a : b));
  const phrase = (k) => wording(d, k, en);
  const s = [];
  if (d.grades.knowledge) s.push(who + " " + phrase("knowledge") + ".");
  if (d.grades.method) {
    if (d.pronoun === "name" && s.length && s[0].length + phrase("method").length < 160)
      s[0] = s[0].slice(0, -1) + (en ? " and " : " und ") + phrase("method") + ".";
    else s.push((s.length ? pro : who) + " " + phrase("method") + ".");
  }
  if (d.grades.quality) s.push(phrase("quality"));
  const paragraphs = s.length ? [s.join(" ")] : [];
  const extras = active(d).filter((k) => BY_ID[k].optional && d.grades[k]);
  for (const group of Object.keys(catalogue.groups)) {
    const sentences = extras.filter((k) => BY_ID[k].group === group).map(phrase);
    if (group === "lead" && d.lead && d.grades.leadership)
      sentences.unshift(pro + " " + phrase("leadership") + ".");
    for (let i = 0; i < sentences.length; i += 3) paragraphs.push(sentences.slice(i, i + 3).join(" "));
  }
  if (d.grades.total)
    paragraphs.push(
      who +
        tense(
          en
            ? " [performs/performed] the assigned duties "
            : " [erledigt/erledigte] die übertragenen Aufgaben ",
        ) +
        phrase("total") +
        ".",
    );
  if (d.grades.conduct)
    paragraphs.push(
      (en
        ? "Conduct towards supervisors and colleagues " + tense("[is/was] ")
        : "Das Verhalten gegenüber Vorgesetzten und " + GROUPS[d.gender] + " " + tense("[ist/war] ")) +
        phrase("conduct") +
        ".",
    );
  return paragraphs;
}
function documents(d) {
  const out = [],
    now = d.kind === "interim",
    train = d.kind === "training";
  for (const en of langs(d)) {
    const company = d.company.trim() || "…",
      who = d.name.trim() || "…",
      first = d.jobs[0],
      last = d.jobs[d.jobs.length - 1];
    const when = (v) => dateText(v, en);
    const start = when(first.from),
      end = when(last.to),
      time = now
        ? (en ? "since " : "seit ") + start
        : (en ? "from " : "vom ") + start + (en ? " to " : " bis zum ") + end;
    const sign = {
      type: "sign",
      line: [d.city.trim(), d.date && when(d.date)].filter(Boolean).join(", "),
      name: d.signer.trim(),
      position: field(d, "position", en),
    };
    const title = TYPES[d.kind][en];
    if (d.cover)
      out.push({
        en,
        blocks: [
          { type: "p", text: d.recipient },
          { type: "title", text: en ? "Your reference" : "Ihr Zeugnis" },
          { type: "p", text: en ? "Dear " + who + "," : "Guten Tag, " + who + "," },
          {
            type: "p",
            text: en
              ? "Please find your reference enclosed. If you have any questions, please contact us."
              : "anbei erhalten Sie Ihr Zeugnis. Bei Fragen können Sie sich gerne an uns wenden.",
          },
          { type: "p", text: en ? "Kind regards," : "Mit freundlichen Grüßen" },
          sign,
        ],
      });
    const blocks = [{ type: "title", text: title }];
    const add = (text, type = "p") => {
      if (text) blocks.push({ type, text });
    };
    if (en) {
      if (now) add(who + " has been employed by " + company + " " + time + ".");
      else if (train) add(who + " undertook vocational training at " + company + " " + time + ".");
      else if (d.kind === "internship") add(who + " worked as an intern at " + company + " " + time + ".");
      else add(who + " was employed by " + company + " " + time + ".");
    } else {
      if (now) add(who + " ist " + time + " bei " + company + " beschäftigt.");
      else if (train) add(who + " absolvierte " + time + " eine Berufsausbildung bei " + company + ".");
      else if (d.kind === "internship")
        add(who + " absolvierte " + time + " ein Praktikum bei " + company + ".");
      else add(who + " war " + time + " bei " + company + " beschäftigt.");
    }
    if (train) add((en ? "Training objective: " : "Ausbildungsziel: ") + (field(d, "goal", en) || "…"));
    d.jobs.forEach((j, i) => {
      const range =
        d.jobs.length > 1
          ? " · " +
            when(j.from) +
            " – " +
            (now && i === d.jobs.length - 1 ? (en ? "present" : "heute") : when(j.to))
          : "";
      add((field(j, "role", en) || "…") + range, "role");
      lines(field(j, "tasks", en)).forEach((t) => add(t, "item"));
    });
    if (train)
      add(
        (en ? "Skills and knowledge acquired: " : "Erworbene Fertigkeiten, Kenntnisse und Fähigkeiten: ") +
          (field(d, "skills", en) || "…"),
      );
    if (d.qualified) {
      assessment(d, en).forEach((t) => add(t));
      add(field(d, "notes", en));
    }
    if (now) add(field(d, "reason", en));
    if (d.closing) {
      if (now)
        add(
          en
            ? "We thank " + who + " for the work to date and look forward to continuing to work together."
            : "Wir danken " +
                who +
                " für die bisherige Arbeit und freuen uns auf die weitere Zusammenarbeit.",
        );
      else
        add(
          en
            ? "We thank " +
                who +
                " for the work performed and wish " +
                (d.pronoun === "she" ? "her" : d.pronoun === "he" ? "him" : who) +
                " all the best for the future."
            : "Wir danken " +
                who +
                " für die Zusammenarbeit und wünschen " +
                (d.pronoun === "she" ? "ihr" : d.pronoun === "he" ? "ihm" : who) +
                " für die Zukunft alles Gute.",
        );
    }
    blocks.push(sign);
    if (usesEsco(d)) add(publicationCredit(en), "credit");
    out.push({ en, blocks });
  }
  return out;
}
// Review signals only. The MIT subset contains seven German formulae and literal words,
// never executable patterns, external scores for people or a fallback grade.
function warningFor(candidate, total) {
  return candidate && total && candidate !== total
    ? "Die Ergänzung enthält eine Formulierung für Stufe " +
        candidate +
        " im Musterkatalog. Gewählt ist Stufe " +
        total +
        ". Den Kontext prüfen."
    : "Zusätzliche Gesamtformel in der Beurteilung auf Wiederholungen und Widersprüche prüfen.";
}
function formulaHints(notes, total) {
  const text = notes.toLowerCase().replace(/\s+/g, " ").trim();
  const hints = [];
  const { frequency, negative, phrases } = mit.cues;
  const qualifiers = [
    "im wesentlichen",
    "im allgemeinen",
    "im großen und ganzen",
    "im grossen und ganzen",
    "insgesamt",
  ];
  const adverbs = [...frequency, "nur teilweise", ...qualifiers];
  const match = new RegExp(
    "(?:\\b(" + adverbs.join("|") + ") )?\\b(?:zu unserer|zur) (?:(vollen|vollsten) )?zufriedenheit\\b",
    "gu",
  );
  for (const found of text.matchAll(match)) {
    const [phrase, adverb, level] = found;
    const prefix = text.slice(Math.max(0, found.index - 100), found.index);
    const suffix = text.slice(found.index + phrase.length);
    if (
      /\b(?:befragung|umfrage|analyse|studie|erhebung)[^.!?]{0,40}$/u.test(prefix) ||
      /^ (?:der|des|von|mit)\b/u.test(suffix)
    )
      continue;
    const previous = prefix
      .trimEnd()
      .split(/[\s,.;:!?]+/u)
      .slice(-3);
    if (
      previous.some((x) => negative.includes(x)) ||
      qualifiers.includes(adverb) ||
      (adverb === "nur teilweise" && level)
    ) {
      hints.push("Eingeschränkte oder verneinte Zufriedenheitsformel in der Ergänzung prüfen.");
      continue;
    }
    const normalized = phrase.replace(/\bzur /, "zu unserer ");
    const canonical = frequency.includes(adverb) ? normalized.replace(adverb, "stets") : normalized;
    const candidate =
      phrases.find((x) => x.phrase.toLowerCase() === normalized)?.grade ??
      phrases.find((x) => x.phrase.toLowerCase() === canonical)?.grade ??
      BY_ID.total.variants.find((x) => x.de.toLowerCase() === canonical)?.grade;
    hints.push(warningFor(candidate, total));
  }
  return [...new Set(hints)];
}
// English performance language is matched only against our own catalogue in a duties sentence.
// In German this complements the shorter satisfaction expressions above.
function catalogueHints(d, en) {
  const text = field(d, "notes", en).toLowerCase().replace(/\s+/g, " ");
  if (!text) return [];
  const hints = [];
  for (const kind of ["interim", "end"])
    for (const grade of [1, 2, 3, 4, 5])
      for (const alt of en ? [false, true] : [true]) {
        const tail = wording({ ...d, kind }, "total", en, alt, grade).toLowerCase();
        const prefix = en ? "the assigned duties " : "die übertragenen aufgaben ";
        if (!text.includes(prefix + tail)) continue;
        if (
          /(?:\bnot\b|\bnever\b|\bdidn['’]t\b|\bnicht\b|\bnie\b)[^.!?]{0,70}(?:the assigned duties|die übertragenen aufgaben)/u.test(
            text,
          )
        )
          hints.push("Verneinte Gesamtformel in der Ergänzung prüfen.");
        else hints.push(warningFor(grade, d.grades.total));
      }
  return [...new Set(hints)];
}

function validDate(s) {
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || s.startsWith("0000")) return false;
  const t = new Date(s + "T12:00Z");
  return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === s;
}
function review(d) {
  const errors = [],
    warnings = [],
    missing = [];
  if (!d.name.trim()) missing.push("Name");
  if (!d.company.trim()) missing.push("Unternehmen");
  if (!d.city.trim()) missing.push("Ort");
  if (!validDate(d.date)) missing.push("Ausstellungsdatum");
  if (!d.signer.trim()) missing.push("unterzeichnende Person");
  if (d.cover && !d.recipient.trim()) missing.push("Anschrift für das Anschreiben");
  if (missing.length) errors.push("Bitte ergänzen – " + missing.join(", ") + ".");
  const now = d.kind === "interim";
  d.jobs.forEach((j, i) => {
    const label = "Station " + (i + 1),
      open = now && i === d.jobs.length - 1;
    if (!validDate(j.from) || (!open && !validDate(j.to)))
      errors.push(label + " – Zeitraum vervollständigen.");
    if (!open && j.from && j.to && j.from > j.to) errors.push(label + " – Ende liegt vor dem Beginn.");
    if (i > 0 && j.from && d.jobs[i - 1].from > j.from)
      errors.push(label + " – Stationen chronologisch anordnen.");
    else if (i > 0 && j.from && d.jobs[i - 1].to >= j.from)
      warnings.push(label + " – zeitliche Überschneidung prüfen.");
    if (d.date && d.date < (open ? j.from : j.to))
      warnings.push(label + " – Ausstellungsdatum und Zeitraum vergleichen.");
    for (const en of langs(d)) {
      if (!field(j, "role", en) || !lines(field(j, "tasks", en)).length)
        errors.push(
          label + " – Funktion und Aufgaben " + (en ? "auf Englisch" : "auf Deutsch") + " ergänzen.",
        );
    }
  });
  const criteria = active(d);
  const unrated = criteria.filter((k) => !d.grades[k]);
  if (unrated.length) errors.push("Bewertung fehlt für " + unrated.map((k) => CRITERIA[k]).join(", ") + ".");
  if (d.qualified && d.grades.total) {
    const different = criteria.filter(
      (k) => k !== "conduct" && d.grades[k] && Math.abs(d.grades[k] - d.grades.total) >= 2,
    );
    if (different.length)
      warnings.push(
        "Mindestens zwei Stufen Abstand zum Gesamturteil – " +
          different.map((k) => CRITERIA[k]).join(", ") +
          ". Bitte begründen oder anpassen.",
      );
  }
  for (const en of langs(d)) {
    if (d.kind === "training" && (!field(d, "goal", en) || !field(d, "skills", en)))
      errors.push(
        "Ausbildungsziel und erworbene Fähigkeiten " + (en ? "auf Englisch" : "auf Deutsch") + " ergänzen.",
      );
  }
  if (d.lang === "both") {
    for (const k of ["position", ...(d.qualified ? ["notes"] : []), ...(now ? ["reason"] : [])]) {
      if (Boolean(field(d, k, 0)) !== Boolean(field(d, k, 1)))
        warnings.push(
          "Die zweite Sprachfassung fehlt bei " +
            { position: "der Funktion der Unterschrift", notes: "der Ergänzung", reason: "dem Anlass" }[k] +
            ".",
        );
    }
    if (d.jobs.some((j) => lines(j.tasks).length !== lines(j.tasksEn).length))
      warnings.push("Die Anzahl der Tätigkeiten unterscheidet sich zwischen Deutsch und Englisch.");
  }
  if (d.qualified && d.lang !== "en" && d.notes) {
    if (
      /\b(bemüht|gesellig|verständnis für (?:die |seine |ihre )?arbeit|im rahmen (?:der|seiner|ihrer) möglichkeiten)\b/iu.test(
        d.notes,
      )
    )
      warnings.push(
        "Die Ergänzung zur Beurteilung enthält eine mehrdeutige Wendung. Eine beobachtbare Leistung beschreiben.",
      );
    warnings.push(...formulaHints(d.notes, d.grades.total));
  }
  if (d.qualified) for (const en of langs(d)) warnings.push(...catalogueHints(d, en));
  const texts = documents(d)
    .flatMap((page) => page.blocks.flatMap((b) => Object.values(b)))
    .concat(d.company, d.footer);
  if (texts.some((s) => /\{\{[^}]+\}\}|\[[^\]]+\]|<[^>]+>|%[a-z]+%|\b(?:xxx|TODO)\b/i.test(s)))
    warnings.push("Möglichen Platzhalter im Dokument prüfen.");
  return { errors, warnings: [...new Set(warnings)] };
}
function parseCSV(input) {
  const fail = (msg) => {
    throw Error(msg);
  };
  const t = input.replace(/^\uFEFF/, "");
  const first = t.split(/\r?\n/)[0];
  const delimiter = [";", ",", "\t"].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = [];
  let row = [],
    cell = "",
    quoted = false,
    afterQuote = false;
  for (let i = 0; i <= t.length; ++i) {
    const ch = i === t.length ? "\n" : t[i];
    if (quoted) {
      if (ch === '"' && t[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
        afterQuote = true;
      } else cell += ch;
    } else if (ch === delimiter || ch === "\r" || ch === "\n") {
      row.push(cell.trim());
      cell = "";
      afterQuote = false;
      if (row.length > 100) fail("Maximal 100 Spalten pro Zeile.");
      if (ch !== delimiter) {
        if (row.some(Boolean)) rows.push(row);
        if (rows.length > 5001) fail("Maximal 5.000 Personen pro Import.");
        if (ch === "\r" && t[i + 1] === "\n") i++;
        row = [];
      }
    } else if (ch === '"' && !cell && !afterQuote) quoted = true;
    else if (afterQuote || ch === '"') fail("Anführungszeichen in der CSV-Datei prüfen.");
    else cell += ch;
  }
  if (quoted) fail("Ein Textfeld in der CSV-Datei wurde nicht geschlossen.");
  if (rows.length < 2) fail("Es fehlen Personen oder Spaltenüberschriften.");
  const hdr = rows.shift().map((x) => x.toLowerCase());
  if (new Set(hdr).size !== hdr.length) fail("Doppelte Spaltenüberschrift.");
  if (!hdr.includes("name") && !(hdr.includes("vorname") && hdr.includes("nachname")))
    fail("Spalte „Name“ oder „Vorname“ und „Nachname“ erforderlich.");
  return rows.map((r, i) => {
    if (r.length !== hdr.length) fail("Spaltenzahl im Datensatz " + (i + 1) + " stimmt nicht.");
    const get = (...names) => names.map((n) => r[hdr.indexOf(n)]).find(Boolean) || "";
    const date = (v) => {
      if (!v) return "";
      const iso = v.replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, "$3-$2-$1");
      if (!validDate(iso)) fail("Datum im Datensatz " + (i + 1) + " prüfen.");
      return iso;
    };
    const name = get("name") || [get("vorname"), get("nachname")].filter(Boolean).join(" ");
    if (!name) fail("Name im Datensatz " + (i + 1) + " fehlt.");
    return {
      name,
      company: get("unternehmen", "firma"),
      jobs: [
        {
          esco: [],
          role: get("funktion", "position"),
          roleEn: get("funktion_en", "position_en"),
          from: date(get("beginn", "eintritt")),
          to: date(get("ende", "austritt")),
          tasks: get("aufgaben", "tätigkeiten"),
          tasksEn: get("aufgaben_en", "tätigkeiten_en"),
        },
      ],
    };
  });
}
// Files written before catalogue v2 have no extra criteria or ESCO content from this app.
function upgradeLegacy(d) {
  if (!d || typeof d !== "object" || Object.hasOwn(d, "schema")) return d;
  const keys = ["knowledge", "method", "quality", "leadership", "conduct", "total"];
  const invalid = () => {
    throw Error("Ungültiges Entwurfsformat.");
  };
  if (
    !d.grades ||
    typeof d.grades !== "object" ||
    Object.keys(d.grades).length !== keys.length ||
    !keys.every((k) => Object.hasOwn(d.grades, k)) ||
    !Array.isArray(d.jobs) ||
    !Array.isArray(d.library) ||
    ["extra", "alternatives", "manualCredit", "trainingSources"].some((k) => Object.hasOwn(d, k))
  )
    invalid();
  const upgradeJob = (j) => {
    if (!j || typeof j !== "object" || Object.hasOwn(j, "esco")) invalid();
    return { ...j, esco: [] };
  };
  return {
    ...d,
    schema: 2,
    extra: [],
    alternatives: [],
    manualCredit: false,
    trainingSources: [],
    grades: { ...initialGrades(), ...d.grades },
    jobs: d.jobs.map(upgradeJob),
    library: d.library.map(upgradeJob),
  };
}

function validateDraft(d) {
  const check = (cond) => {
    if (!cond) throw Error("Ungültiges Entwurfsformat.");
  };
  function shape(v, example) {
    check(v && typeof v === "object" && !Array.isArray(v));
    check(Object.keys(v).every((key) => Object.hasOwn(example, key)));
    for (const [k, value] of Object.entries(example)) {
      check(Object.hasOwn(v, k) && typeof v[k] === typeof value);
      if (typeof value === "string") check(v[k].length <= (k === "logo" ? 1600000 : 100000));
    }
  }
  shape(d, blank());
  check(d.schema === 2);
  function ids(list, allowed, max) {
    check(
      Array.isArray(list) &&
        list.length <= max &&
        new Set(list).size === list.length &&
        list.every((v) => typeof v === "string" && allowed(v)),
    );
  }
  ids(d.extra, (k) => extraIds.includes(k), extraIds.length);
  ids(d.alternatives, (k) => Object.hasOwn(BY_ID, k), criterionOrder.length);
  ids(d.trainingSources, (k) => k.startsWith("skill/") && sourceIds.has(k), 2000);
  const checkJob = (j, example) => {
    shape(j, example);
    ids(j.esco, (k) => sourceIds.has(k), 2000);
  };
  check(
    Object.hasOwn(TYPES, d.kind) &&
      ["de", "en", "both"].includes(d.lang) &&
      ["name", "he", "she"].includes(d.pronoun) &&
      Object.hasOwn(GROUPS, d.gender),
  );
  check(Array.isArray(d.jobs) && d.jobs.length >= 1 && d.jobs.length <= 50);
  for (const j of d.jobs) checkJob(j, emptyJob());
  shape(d.grades, blank().grades);
  check(Object.values(d.grades).every((g) => Number.isInteger(g) && g >= 0 && g <= 5));
  check(Array.isArray(d.library) && d.library.length <= 100);
  for (const j of d.library) checkJob(j, fromRole(ROLES[0]));
  check(!d.logo || /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(d.logo));
  return d;
}
