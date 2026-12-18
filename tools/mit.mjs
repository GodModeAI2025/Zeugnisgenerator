// Only the explicitly listed keys, category headings and review cues cross the import boundary.
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { get } from "./github-blob.mjs";

const mode = process.argv[2];
if (!mode)
  throw Error("Aufruf: node tools/mit.mjs --github oder node tools/mit.mjs <Git-Blob-Ordner> [--write]");
const refs = JSON.parse(await readFile(new URL("sources.json", import.meta.url), "utf8"));
const groups = "akleemans/zeugnisanalyse",
  bilingual = "purnama/recommendation-letter",
  subjects = "verfriemelt-dot-org/arbeitszeugnisgenerator",
  signals = "DACHDigitalwerk/arbeitszeugnis-geheimcode-decoder-dach",
  formula = "haZiinstinct/DoZii",
  work = "GodModeAI2025/WorkMCP";
refs[formula] = {
  ref: "c6142ddba93ebdf39c8aea4b7e7d79a249f79f0f",
  files: {
    LICENSE: "1a39b2f77682f499b3d7ac5d886cf0ae698d5f53",
    "src/shared/zeugnis-formel.ts": "c6c0cfc176322ae8b21e94f1630a899e9c2044e5",
  },
};
refs[work] = {
  ref: "84f463dbf72d61da1e6f80b5194d84e32f8e2a35",
  files: {
    LICENSE: "2f6e45e986fd918ea8d844c225c57b74194bb111",
    "src/workmcp/sources/esco.py": "00494845bc7ca26471fa49158025b4269f197e57",
  },
};
const use = new Map([
  [
    groups,
    [
      "Rubriken der ersten CSV-Spalte, zusammengeführt und Themen zugeordnet. Keine Beispielsätze oder Noten.",
      "First-column headings only, grouped and mapped to topics. No sample sentences or grades.",
    ],
  ],
  [
    bilingual,
    [
      "Gemeinsame deutsche und englische Bereichsschlüssel als Zuordnung zu den Abschnitten. Keine Vorlagentexte.",
      "Shared German and English section keys mapped to document sections. No template text.",
    ],
  ],
  [
    subjects,
    [
      "Themenbezeichnungen und Feldnamen aus der PHP-Konfiguration. Keine vorgegebenen Bewertungen oder Austrittsgründe.",
      "Topic labels and field names from the PHP configuration. No preset assessments or reasons for leaving.",
    ],
  ],
  [
    signals,
    [
      "Sieben kurze deutsche Wendungen zum Abgleich mit dem Freitext, ohne Interpretationen, Warnflags oder Ersatztexte.",
      "Seven short German phrases for checking free text. No interpretations, flags or replacement texts.",
    ],
  ],
  [
    formula,
    [
      "Zeitadverbien und Verneinungen für die deutsche Prüfhilfe, im Kontext ausgewertet. Keine automatische Notenvergabe.",
      "Frequency adverbs and negations for contextual checks in German. No automatic grading.",
    ],
  ],
  [
    work,
    [
      "ESCO-Abruf und Normalisierung beim Katalogaufbau. WorkMCP läuft nicht im Browser. Für die Klassifikation gelten die eigenen EU-Bedingungen.",
      "ESCO retrieval and normalisation at build time. WorkMCP does not run in the browser. Separate EU terms cover the classification.",
    ],
  ],
]);
const projects = [];
const raw = {};
for (const [repo, [de, en]] of use) {
  const { ref, files } = refs[repo];
  assert.match(ref, /^[a-f0-9]{40}$/);
  const contents = {};
  for (const file of Object.keys(files)) contents[file] = await get(refs, mode, repo, file);
  const licenseText = contents.LICENSE;
  assert.match(licenseText, /MIT License/i);
  assert.match(licenseText, /Copyright/i);
  assert.match(licenseText.replace(/\s+/g, " "), /permission notice shall be included/i);
  assert.match(licenseText, /WITHOUT WARRANTY/i);
  projects.push({ repo, ref, files, license: "MIT", licenseText, de, en });
  raw[repo] = contents;
}

// Selection is by heading, never by position, score or evaluation text.
const topics = {
  Fachwissen: "knowledge",
  Erfahrung: "experience",
  "Anwendung & Umsetzung": "transfer",
  Lernbereitschaft: "learning",
  "Organisation & Planung": "planning",
  "Qualitätsbewusstes Handeln": "accuracy",
  Produktivität: "productivity",
  "Wirtschaftliches Denken": "business",
  Kostenbewusstsein: "cost",
  Kundenorientierung: "customer",
  Problemlösung: "solving",
  "Innovation & Kreativität": "innovation",
  Leistungsvermögen: "resilience",
  "Engagement & Initiative": "initiative",
  Verantwortungsbewusstsein: "responsibility",
  "Entscheidungsfähigkeit & Selbständigkeit": "judgement",
  Flexibilität: "flexibility",
  "Information & Kommunikation": "communication",
  "Kooperation & Teamwork": "teamwork",
  Auftreten: "representation",
  Sozialverhalten: "conduct",
  Führungsverhalten: "leadership",
  "Betreuung von Mitarbeitenden": "mentoring",
};
const headings = [
  ...new Set(
    raw[groups]["zeugnissprache.csv"]
      .trim()
      .split(/\r?\n/)
      .map((x) => x.split(";")[0]),
  ),
];
assert.equal(headings.length, 36);
const csv = headings
  .filter((x) => x !== "Loyalität")
  .map((label) => {
    const to = topics[label.replace(/ (I{1,3}|IV)$/u, "")];
    assert.ok(to, label);
    return { label, to };
  });
assert.equal(csv.length, 35);

const fields = {
  fachwissen: "knowledge",
  weiterbildung: "learning",
  auffassungsgabe: "comprehension",
  denk_und_urteilsvermoegen: "judgement",
  leistungsbereitschaft: "initiative",
  belastbarkeit: "resilience",
  arbeitsweise: "method",
  arbeitsergebnis: "quality",
  fuehrungsverhalten: "leadership",
  zuverlaessigkeit: "reliability",
  sozialverhalten: "conduct",
  gesamtbeurteilung: "total",
  schlussformulierungen: "closing",
};
const php = Array.from(
  raw[subjects]["config/texts.php"].matchAll(/'subject'\s*=>\s*'([^']+)',\s*'name'\s*=>\s*'([^']+)'/gu),
  ([, label, key]) => ({ label, key, to: fields[key] }),
);
assert.equal(php.length, 13);
assert.ok(php.every((x) => x.to));
const sections = {
  introduction: "introduction",
  duties: "tasks",
  knowledge: "knowledge",
  willingness: "initiative",
  workstyle: "method",
  quality: "quality",
  resilience: "resilience",
  leadership: "leadership",
  overall: "total",
  social: "conduct",
  farewell: "closing",
};
const [de, en] = ["de", "en"].map((lang) => JSON.parse(raw[bilingual]["i18n/" + lang + ".json"]).form);
const i18n = Object.entries(sections).map(([field, to]) => {
  const key = field + "Variants";
  assert.ok(Object.hasOwn(de, key) && Object.hasOwn(en, key));
  assert.deepEqual(Object.keys(de[key]).sort(), Object.keys(en[key]).sort());
  return { key, to };
});
const select = ["ges_1", "ges_1b", "ges_2", "ges_2b", "ges_3", "ges_3b", "ges_4"];
const phrases = JSON.parse(raw[signals]["codes.json"])
  .filter((x) => select.includes(x.id))
  .map(({ id, phrase, grade }) => ({ id, phrase, grade }));
assert.deepEqual(
  phrases.map((x) => x.id),
  select,
);
const source = raw[formula]["src/shared/zeugnis-formel.ts"];
// Extract literal words only. Never compile upstream regexes or run upstream applications.
function alternatives(re) {
  const words = source.match(re)?.[1]?.split("|");
  assert.ok(words?.length && words.every((w) => /^[a-zäöü]+$/u.test(w)));
  return words;
}
const frequency = alternatives(/const ALWAYS = '\(\?:([a-z|]+)\)'/);
const negative = alternatives(/const NEGATION_BEFORE_RE = \/\(\?:([a-z|]+)\)/);
assert.equal(frequency.length, 5);
assert.equal(negative.length, 6);
assert.match(raw[work]["src/workmcp/sources/esco.py"], /def normalize_occupation\(/);

const output = {
  version: 1,
  projects,
  topics: { [groups]: csv, [subjects]: php, [bilingual]: i18n },
  cues: { phrases, frequency, negative },
};
const dest = new URL("../daten/mit.json", import.meta.url);
if (process.argv[3] === "--write") await writeFile(dest, JSON.stringify(output, null, 2) + "\n");
else assert.deepEqual(JSON.parse(await readFile(dest, "utf8")), output);
console.log(
  "Geprüft ·",
  projects.length,
  "MIT-Projekte ·",
  csv.length + php.length + i18n.length,
  "Zuordnungen ·",
  phrases.length,
  "Formeln ·",
  frequency.length + negative.length,
  "Signalwörter",
);
