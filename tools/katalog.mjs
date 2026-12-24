// Build and verify the single-file application. No network access or npm packages.
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const file = (path) => new URL("../" + path, import.meta.url);
const read = (path) => readFile(file(path), "utf8");
const check = async (path, target) => {
  if (process.argv[2] === "--write") await writeFile(file(path), target);
  else
    assert.ok(
      (await read(path)) === target,
      path + " stimmt nicht mit den Quellen überein. Mit --write neu bauen.",
    );
};
const sha = (algo, bytes) => createHash(algo).update(bytes).digest("hex");
const gitBlob = (text) => sha("sha1", "blob " + Buffer.byteLength(text) + "\0" + text);
const c = JSON.parse(await read("daten/katalog.json"));
const pins = JSON.parse(await read("tools/datenstand.json"));
async function verified(name) {
  const raw = await read("daten/" + name + ".json");
  assert.equal(
    sha("sha256", raw),
    pins[name],
    name + " weicht vom geprüften Stand ab. Herkunft und Rechte vor einer Aktualisierung prüfen.",
  );
  return JSON.parse(raw);
}
const mit = await verified("mit"),
  esco = await verified("esco");
const langs = ["de", "en"];
function unique(rows, what) {
  assert.equal(new Set(rows).size, rows.length, "Doppelte Einträge bei " + what);
}
const validText = (t) =>
  typeof t === "string" && t === t.trim() && t.length > 0 && !/[\x00-\x1f]|<[^>]+>/.test(t);
function checkPair(pair, own = false) {
  for (const lang of langs) {
    const t = pair[lang];
    assert.ok(validText(t), "Ungültiger Text in " + lang + ": " + String(t).slice(0, 200));
    if (own) assert.doesNotMatch(t.replace(/\[[^/\[\]]+\/[^/\[\]]+\]/gu, ""), /[\[\]{}%]|\bTODO\b/gu);
  }
}
function checkIds(rows) {
  unique(
    rows.map((x) => x.id),
    "IDs",
  );
  for (const row of rows) assert.match(row.id, /^[a-z][a-z0-9-]*$/u);
}
function checkCatalogue() {
  assert.equal(c.version, 2);
  const steps = [1, 2, 3, 4, 5];
  assert.deepEqual(
    c.grades.map((g) => g.grade),
    steps,
  );
  c.grades.forEach((g) => checkPair({ de: g.label, en: g.en }));
  Object.values(c.groups).forEach((x) => checkPair(x));
  Object.values(c.sectors).forEach((x) => checkPair(x));
  checkIds(c.criteria);
  checkIds(c.roles);
  assert.deepEqual(
    c.criteria.filter((x) => !x.optional).map((x) => x.id),
    ["knowledge", "method", "quality", "leadership", "conduct", "total"],
  );
  assert.ok(c.criteria.length >= 30 && c.roles.length >= 100);
  const pairs = [];
  for (const item of c.criteria) {
    checkPair({ de: item.label, en: item.en });
    assert.ok(Object.hasOwn(c.groups, item.group));
    assert.equal(item.optional, item.group !== "core");
    assert.equal(item.leadOnly, item.id === "leadership" || item.group === "lead");
    assert.deepEqual(
      item.variants.map((v) => v.grade),
      steps,
    );
    for (const v of item.variants)
      for (const x of [v, v.alternative]) {
        checkPair(x, true);
        pairs.push(x);
        for (const lang of langs) {
          if (item.optional) {
            assert.match(x[lang], /\[[^\]]+\/[^\]]+\]/);
            assert.match(x[lang], /\.$/);
            assert.ok((x[lang].match(/~/g) || []).length <= 1);
          } else assert.ok(!x[lang].includes("~"));
        }
      }
  }
  for (const role of c.roles) {
    checkPair(role, true);
    assert.ok(Object.hasOwn(c.sectors, role.sector));
    assert.ok(role.aliases.every(validText));
    assert.ok(role.tasks.length >= 4);
    role.tasks.forEach((t) => checkPair(t, true));
  }
  const tasks = c.roles.flatMap((r) => r.tasks);
  for (const lang of langs) {
    const key = (x) => x[lang].toLowerCase().replace(/\s+/g, " ").normalize();
    unique(c.roles.map(key), "Rollen " + lang);
    unique(pairs.map(key), "Formulierungen " + lang);
    unique(tasks.map(key), "Aufgaben " + lang);
  }
  return {
    criteria: c.criteria.length,
    versions: pairs.length,
    profiles: c.roles.length,
    tasks: tasks.length,
  };
}
function checkMIT() {
  assert.equal(mit.version, 1);
  assert.equal(mit.projects.length, 6);
  unique(
    mit.projects.map((x) => x.repo),
    "Projekte",
  );
  for (const project of mit.projects) {
    assert.equal(project.license, "MIT");
    assert.match(project.ref, /^[a-f0-9]{40}$/);
    assert.equal(gitBlob(project.licenseText), project.files.LICENSE);
    assert.match(project.licenseText, /Copyright/i);
    assert.match(project.licenseText.replace(/\s+/gu, " "), /permission notice shall be included/i);
    assert.match(project.licenseText, /WITHOUT WARRANTY/i);
  }
  const fields = new Set([...c.criteria.map((x) => x.id), "introduction", "tasks", "closing"]);
  for (const [repo, rows] of Object.entries(mit.topics)) {
    assert.ok(mit.projects.some((x) => x.repo === repo));
    for (const row of rows) assert.ok(fields.has(row.to), row.to);
  }
  for (const token of [...mit.cues.negative, ...mit.cues.frequency]) assert.match(token, /^[a-zäöü]+$/u);
  for (const item of mit.cues.phrases) {
    assert.deepEqual(Object.keys(item), ["id", "phrase", "grade"]);
    assert.ok([1, 2, 3, 4].includes(item.grade));
    assert.match(item.phrase, /Zufriedenheit$/);
  }
}
function checkEsco() {
  const { meta: m, roles, skills } = esco;
  assert.equal(m.version, "v1.2.1");
  assert.equal(m.workMCP, mit.projects.find((x) => x.repo === "GodModeAI2025/WorkMCP").ref);
  assert.equal(m.prefix, "http://data.europa.eu/esco/");
  assert.equal(m.terms, "https://esco.ec.europa.eu/en/use-esco/download/privacy-statement");
  assert.equal(m.credit, "This service uses the ESCO classification of the European Commission.");
  assert.equal(m.publication, "This publication uses the ESCO classification of the European Commission.");
  assert.ok(m.de.includes("Bearbeiteter") && m.en.includes("Adapted"));
  assert.equal(roles.length, 3039);
  assert.ok(skills.length > 10000);
  unique(
    roles.map((r) => r.code),
    "ESCO-Codes",
  );
  for (const rows of [roles, skills]) {
    unique(
      rows.map((r) => r.id),
      "ESCO-Kennungen",
    );
    for (const row of rows) {
      assert.match(row.id, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
      checkPair(row);
    }
  }
  for (const s of skills) {
    assert.deepEqual(Object.keys(s), ["id", "kind", "de", "en", ...(s.kind === "skill" ? ["duty"] : [])]);
    if (s.kind === "skill") {
      checkPair(s.duty);
      assert.match(s.duty.en, /^[A-Z][a-z-]+ing\b/);
      assert.doesNotMatch(s.duty.en, /\byour(?:self)?\b/iu);
    }
    assert.ok(["skill", "knowledge"].includes(s.kind));
  }
  for (const lang of langs)
    unique(
      skills.filter((s) => s.kind === "skill").map((s) => s.duty[lang]),
      "ESCO-Tätigkeiten " + lang,
    );
  let links = 0,
    taskLinks = 0;
  const used = new Set();
  for (const row of roles) {
    assert.deepEqual(Object.keys(row), [
      "id",
      "code",
      "de",
      "en",
      "aliasesDe",
      "aliasesEn",
      "essential",
      "optional",
    ]);
    assert.match(row.code, /^\d{4}(?:\.\d+)*$/);
    for (const list of [row.aliasesDe, row.aliasesEn]) {
      assert.ok(Array.isArray(list) && list.every(validText) && list.length <= 25);
      unique(list, "Suchwörter " + row.code);
    }
    const ids = row.essential.concat(row.optional);
    unique(ids, "Verknüpfungen " + row.code);
    for (const i of ids) {
      assert.ok(Number.isInteger(i) && i >= 0 && i < skills.length);
      used.add(i);
      links++;
      if (skills[i].kind === "skill") taskLinks++;
    }
    assert.ok(
      ids.some((i) => skills[i].kind === "skill"),
      "Keine Tätigkeit " + row.code,
    );
  }
  assert.equal(used.size, skills.length);
  const tasks = skills.filter((x) => x.kind === "skill").length;
  return {
    occupations: roles.length,
    skills: tasks,
    knowledge: skills.length - tasks,
    links,
    taskLinks,
    aliasesDe: roles.reduce((n, r) => n + r.aliasesDe.length, 0),
    aliasesEn: roles.reduce((n, r) => n + r.aliasesEn.length, 0),
  };
}
const crypt = await read("src/schutz.js");
assert.equal(sha("sha256", crypt), pins.schutz, "src/schutz.js weicht vom geprüften Baustein ab.");
const indented = (text) =>
  text
    .replace(/\r\n/g, "\n")
    .trimEnd()
    .split("\n")
    .map((line) => (line ? "    " + line.trimEnd() : ""))
    .join("\n");
const own = checkCatalogue();
checkMIT();
const eu = checkEsco();
const notices =
  `# Quellen und Lizenzhinweise · Third-party notices

**Privates, nicht kommerzielles Projekt von GodModeAI2025.** Der Zeugnisgenerator steht kostenlos zum Ausprobieren bereit. Die Bewertungssätze und Musteraufgaben wurden für dieses Projekt mit KI-Unterstützung formuliert und enthalten gebräuchliche Zeugnisformeln. Unten steht, welche Daten und Werkzeuge zum Einsatz kommen. Die jeweiligen Lizenzen gelten für die genannten Bestandteile. Diese Hinweise erteilen keine pauschale Lizenz für das Gesamtprojekt.

[Hinweise zum Projekt](docs/NUTZUNG.md) · [Datenschutz](docs/DATENSCHUTZ.md) · [Impressum](https://godmodeai2025.github.io/MarkZimmermann/)

**Private, non-commercial project by GodModeAI2025.** You can try the generator free of charge. The assessment wording and sample duties were written for this project with AI assistance and include conventional phrases. The entries below describe the data, tools and adaptations. Each licence covers the component it identifies. These notices do not license the project as a whole.

[Privacy](https://godmodeai2025.github.io/Zeugnisgenerator/#privacy) · [Legal notice](https://godmodeai2025.github.io/MarkZimmermann/)

## ESCO ${esco.meta.version} · ${esco.meta.rights}

${esco.meta.credit}

${esco.meta.publication}

${esco.meta.de} ${esco.meta.en}

Stand / Snapshot ${esco.meta.retrieved} · [Original](https://esco.ec.europa.eu/) · [Bedingungen, Abschnitt B / Terms, section B](${esco.meta.terms}) · [Beschluss / Decision 2011/833/EU](https://eur-lex.europa.eu/eli/dec/2011/833/oj) · [API](https://esco.ec.europa.eu/en/use-esco/use-esco-services-api)

Für die Daten in [daten/esco.json](daten/esco.json) gelten die ESCO-Bedingungen. WorkMCP diente zum Abruf der Daten. Seine MIT-Lizenz bezieht sich auf das Werkzeug. Je nach Verwendung den oben genannten Dienst- oder Publikationshinweis beibehalten und Bearbeitungen kennzeichnen. Die Quellenangabe bedeutet keine Prüfung oder Empfehlung durch die Europäische Kommission. Bezeichnungen und Übersetzungen vor der Nutzung kontrollieren.

The ESCO terms apply to [daten/esco.json](daten/esco.json). WorkMCP retrieved the data. Its MIT licence covers the tool. Keep the applicable service or publication credit above and identify adaptations. No review or endorsement by the European Commission is implied. Check labels and translations before use.

Weitere Informationen / Further information · [Allgemeiner EU-Rechtehinweis](https://commission.europa.eu/legal-notice_en) · [CC BY 4.0, soweit der allgemeine Hinweis gilt](https://creativecommons.org/licenses/by/4.0/). Die besonderen Bedingungen für ESCO stehen oben. The specific ESCO terms are linked above.

## MIT

Dieses private Projekt nutzt Beiträge aus fünf Projekten und das Werkzeug WorkMCP unter der [MIT-Lizenz](https://opensource.org/license/mit). In Kopien und wesentlichen Teilen die Copyright- und Erlaubnisvermerke beibehalten. Die vollständigen Lizenztexte einschließlich Haftungsausschluss stehen auch in [daten/mit.json](daten/mit.json) und in der Offline-Datei unter „Quellen & Lizenzen“.

This private project uses contributions from five projects and the WorkMCP tool under the MIT licence. Retain the copyright and permission notices in copies or substantial portions. Full texts including disclaimers are also accessible offline under “Sources & licences”.

` +
  mit.projects
    .map((p) => {
      const base = "https://github.com/" + p.repo;
      return (
        `### [${p.repo}](${base}/tree/${p.ref})

${p.de}

${p.en}

${Object.keys(p.files)
  .map((path) => "[" + path + "](" + base + "/blob/" + p.ref + "/" + path + ")")
  .join(" · ")}

` + indented(p.licenseText)
      );
    })
    .join("\n\n") +
  `

## Verschlüsselung für Empfänger · Encryption for recipients

[src/schutz.js](src/schutz.js) bündelt [@noble/ciphers](https://github.com/paulmillr/noble-ciphers), [@noble/curves](https://github.com/paulmillr/noble-curves), [@noble/hashes](https://github.com/paulmillr/noble-hashes), [@noble/post-quantum](https://github.com/paulmillr/noble-post-quantum) und [@scure/base](https://github.com/paulmillr/scure-base) unter der MIT-Lizenz sowie [age-encryption](https://github.com/FiloSottile/typage) unter einer BSD-Lizenz mit drei Klauseln. Sie dienen dem freiwilligen Austausch mit bestimmten Personen. Versionen und vollständige Lizenztexte stehen unten, im Kopf der Datei und in der Offline-Datei unter „Quellen & Lizenzen“.

This file bundles five MIT-licensed packages and age-encryption under the three-clause BSD licence for the optional exchange with specific people. Versions and full licence texts follow and are also accessible offline under “Sources & licences”.

` +
  indented(crypt.match(/\/\*!([\s\S]*?)\*\//)[1].trim()) +
  "\n";
const escapeJSON = (s) => s.replaceAll("<", "\\u003c");
const data = { catalog: c, mit, esco };
let html = await read("src/vorlage.html");
const hashes = [];
for (const key of [
  "style",
  "catalog",
  "mit",
  "esco",
  "schutz",
  "model",
  "files",
  "hinweise",
  "empfaenger",
  "app",
]) {
  const token = "<!-- inline " + key + " -->";
  assert.equal(html.split(token).length, 2, "Marker fehlt oder mehrfach vorhanden: " + key);
  let replacement;
  if (Object.hasOwn(data, key)) {
    const json = key === "esco" ? await read("daten/esco.json") : JSON.stringify(data[key], null, 2) + "\n";
    replacement = `<script type="application/json" id="${key}">\n${escapeJSON(json)}</script>`;
  } else {
    const style = key === "style",
      code = await read("src/" + key + (style ? ".css" : ".js"));
    assert.doesNotMatch(code, /<\/(?:style|script)/i);
    const body = "\n" + code.replace(/\r\n?/g, "\n");
    if (!style) hashes.push("'sha256-" + createHash("sha256").update(body).digest("base64") + "'");
    replacement =
      (style ? "<style>" : '<script id="' + key + '">') + body + (style ? "</style>" : "</script>");
  }
  html = html.replace(token, () => replacement);
}
assert.equal(html.split("__SCRIPT_HASHES__").length, 2);
html = html.replace("__SCRIPT_HASHES__", hashes.join(" "));
await check("THIRD_PARTY_NOTICES.md", notices);
await check("index.html", html);
console.log(
  JSON.stringify(
    { own, eu, mit: mit.projects.length, bytes: Buffer.byteLength(html), sha256: sha("sha256", html) },
    null,
    2,
  ),
);
