import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const raw = html.match(/<script type="application\/json" id="catalog">([\s\S]*?)<\/script>/)[1];
const rawById = Object.fromEntries(
  ["catalog", "mit", "esco"].map((id) => [
    id,
    html.split('<script type="application/json" id="' + id + '">')[1].split("</script>")[0],
  ]),
);
const document = {
  getElementById(id) {
    assert.ok(Object.hasOwn(rawById, id));
    return { textContent: rawById[id] };
  },
};
test("Die HTML-Datei enthält exakt den extern gepflegten Musterkatalog", () => {
  assert.deepEqual(
    JSON.parse(raw),
    JSON.parse(readFileSync(new URL("../daten/katalog.json", import.meta.url), "utf8")),
  );
});
const sources = ["model", "files"].map((k) => html.split('<script id="' + k + '">')[1].split("</script>")[0]);
const api = runInNewContext(
  sources.join("\n") +
    "\n;({blank,sample,documents,review,parseCSV,seal,unseal,draftPayload,word,fromRole,ROLES,LEVELS,CRITERIA,TYPES,GROUPS,validateDraft,upgradeLegacy,active,applyProfile,asProfile,findProfiles,criterionTerms,usesEsco,wording,esco,mit,catalogue,extraIds})",
  { document, crypto, TextEncoder, TextDecoder, atob, btoa, Blob },
);
const { sample, documents, review, parseCSV } = api;
const txt = (d) =>
  documents(d)
    .flatMap((p) => p.blocks.map((b) => b.text || b.name))
    .join("\n");

test("Beispieldaten sind vollständig, neuer Entwurf enthält weder Daten noch Noten", () => {
  assert.equal(review(sample()).errors.length, 0);
  assert.equal(review(sample()).warnings.length, 0);
  assert.ok(review(api.blank()).errors.length);
  assert.ok(Object.values(api.blank().grades).every((n) => n === 0));
  assert.doesNotMatch(txt(api.blank()), /Bergmann|Nordlicht|Zufriedenheit/);
});
test("Kein Texttreffer in der Aufgabenliste vergibt eine Note", () => {
  const d = sample();
  const g = { ...d.grades };
  d.jobs[0].tasks = "Die Befragung zur Zufriedenheit der Gäste gehörte zum Aufgabengebiet.";
  assert.equal(review(d).warnings.length, 0);
  assert.deepEqual({ ...d.grades }, g);
  d.grades.total = 0;
  assert.ok(review(d).errors.some((x) => x.includes("Gesamturteil")));
  assert.doesNotMatch(txt(d), /stets zu unserer/);
});
test("Einfaches Zeugnis blendet Bewertungen, Freitext und Führung aus", () => {
  const d = sample();
  d.qualified = false;
  d.lead = true;
  d.grades.leadership = 2;
  d.notes = "VERTRAULICH";
  assert.doesNotMatch(txt(d), /Zufriedenheit|Verhalten|VERTRAULICH|Fachkenntnisse|Team wirksam/);
  assert.equal(review(d).errors.length, 0);
});
test("Aktuelle Station läuft im Zwischenzeugnis weiter, frühere Station endet", () => {
  const d = sample();
  d.kind = "interim";
  d.lang = "both";
  d.jobs.unshift({ ...d.jobs[0], from: "2021-01-01", to: "2022-03-31" });
  assert.match(txt(d), /31\. März 2022/);
  assert.match(txt(d), /seit 1\. Januar 2021/);
  assert.match(txt(d), /since 1 January 2021/);
  assert.doesNotMatch(txt(d), /bis zum|wünschen|worked as|erledigte/);
  assert.equal(review(d).errors.length, 0);
});
test("Ausbildung erfordert in beiden Sprachen Ziel und erworbene Fähigkeiten", () => {
  const d = sample();
  d.kind = "training";
  d.lang = "both";
  assert.equal(review(d).errors.length, 2);
  Object.assign(d, {
    goal: "Abschluss A",
    goalEn: "Qualification A",
    skills: "Tests planen",
    skillsEn: "Planning tests",
  });
  assert.equal(review(d).errors.length, 0);
  assert.match(txt(d), /Planning tests/);
});
test("Reihenfolge, Überschneidungen, fehlende Übersetzung, Platzhalter und Notenabstand", () => {
  const d = sample();
  d.jobs.push({ ...d.jobs[0], from: "2021-01-01" });
  assert.ok(review(d).errors.some((x) => x.includes("chronologisch")));
  d.jobs[1].from = "2024-01-01";
  d.lang = "both";
  d.jobs[0].roleEn = "";
  d.grades.quality = 5;
  d.notes = "Er war bemüht, [Projekt] abzuschließen.";
  const r = review(d);
  assert.match(r.errors.join(), /Englisch/);
  for (const s of ["Überschneidung", "Abstand", "Ergänzung", "Platzhalter", "mehrdeutige"])
    assert.ok(
      r.warnings.some((x) => x.includes(s)),
      s,
    );
});
test("Alle Kriterien, Zeitformen, Pronomen und Schreibweisen ergeben lesbare Bausteine", () => {
  const d = sample();
  d.lead = true;
  d.lang = "both";
  for (const kind of Object.keys(api.TYPES))
    for (const gender of Object.keys(api.GROUPS))
      for (const pronoun of ["he", "she", "name"])
        for (let g = 1; g <= 5; g++) {
          Object.assign(d, { kind, gender, pronoun });
          for (const k of Object.keys(api.CRITERIA)) d.grades[k] = g;
          const t = txt(d);
          assert.doesNotMatch(t, /undefined|null|\[|\]|\{|\}|\.\./u);
          assert.ok(t.includes(api.GROUPS[gender]));
          assert.equal(documents(d).length, 2);
        }
});
test("Sprachen und Anschreiben bleiben getrennt", () => {
  const d = sample();
  d.lang = "both";
  d.cover = true;
  d.recipient = "Adresse";
  const docs = documents(d);
  assert.equal(docs.length, 4);
  assert.equal(docs[1].blocks[0].text, "Arbeitszeugnis");
  assert.equal(docs[3].blocks[0].text, "Employment reference");
  assert.ok(!JSON.stringify(docs[3]).includes("Projektmanagerin"));
  assert.ok(!JSON.stringify(docs[1]).includes("Adresse"));
  assert.equal(api.ROLES.length, 100);
  for (const role of api.ROLES) {
    const job = api.fromRole(role);
    assert.equal(job.tasks.split("\n").length, 4);
    assert.equal(job.tasksEn.split("\n").length, 4);
  }
});
test("CSV unterstützt BOM, CRLF, Anführungszeichen und Zeilenumbrüche", () => {
  const items = parseCSV(
    '\uFEFFVorname;Nachname;Aufgaben;Beginn;Ende\r\nJan;Weiß;"Text; mit ""Zitat""\r\nZweite Zeile";29.02.2024;2025-01-01\r\n',
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].name, "Jan Weiß");
  assert.equal(items[0].jobs[0].tasks, 'Text; mit "Zitat"\r\nZweite Zeile');
  assert.equal(items[0].jobs[0].from, "2024-02-29");
  assert.equal(parseCSV("Name,Funktion\nAlex,Test")[0].jobs[0].role, "Test");
  assert.equal(parseCSV("Name\tUnternehmen\nAlex\tT")[0].company, "T");
  assert.throws(() => parseCSV("Name,Beginn\nAlex,29.02.2025"));
  assert.throws(() => parseCSV('Name,Unternehmen\n"Alex,B'));
  assert.throws(() => parseCSV("Name,Name\nAlex,B"));
  assert.throws(() => parseCSV("Name,Funktion\nA,B,C"));
});
test("Entwurfsdatei bewahrt Felder und erkennt falsches Passwort und Veränderungen", async () => {
  const d = sample(),
    pw = "Prüfmuster — 2026!";
  d.library.push(api.fromRole(api.ROLES[1]));
  const a = await api.seal(d, pw),
    b = await api.seal(d, pw);
  assert.notEqual(a, b);
  assert.doesNotMatch(a, /Bergmann|Nordlicht/);
  assert.equal(JSON.stringify(await api.unseal(a, pw)), JSON.stringify(d));
  await assert.rejects(api.unseal(a, pw + "X"));
  const c = JSON.parse(a);
  c.ciphertext = (c.ciphertext[0] === "A" ? "B" : "A") + c.ciphertext.slice(1);
  await assert.rejects(api.unseal(JSON.stringify(c), pw));
  await assert.rejects(api.seal(d, "kurz"));
  assert.throws(() => api.validateDraft({ ...d, logo: "https://example.com/image.jpg" }));
  assert.throws(() => api.validateDraft({ ...d, kind: "unknown" }));
});
test("Word-Paket hat XML-Inhalt, getrennte Sprachseiten und maskiert Sonderzeichen", async () => {
  const d = sample();
  d.lang = "both";
  d.name = "M. Weiß & <Partner>";
  const blob = api.word(d);
  const bytes = Buffer.from(await blob.arrayBuffer());
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  const raw = bytes.toString("utf8");
  assert.match(raw, /M. Weiß &amp; &lt;Partner&gt;/);
  assert.match(raw, /word\/footer1.xml/);
  assert.match(raw, /w:pageBreakBefore/);
});
test("Keine aktiven Netzwerkressourcen und keine Browserdatenbank im Generator", () => {
  assert.doesNotMatch(
    html.replace(/<script type="application\/json"[^>]+>[\s\S]*?<\/script>/g, ""),
    /<script[^>]+src=|\bfetch\s*\(|XMLHttpRequest|navigator.sendBeacon|localStorage|indexedDB|sessionStorage|WebSocket/,
  );
  assert.match(html, /connect-src 'none'/);
});
test("Die HTML-Datei erlaubt nur die sechs mitgelieferten Skripte und setzt keinen Referrer", () => {
  const expected = [...html.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g)];
  assert.deepEqual(
    expected.map(([, id]) => id),
    ["schutz", "model", "files", "hinweise", "empfaenger", "app"],
  );
  const permitted = html.match(/script-src ([^;]+)/)[1].split(" ");
  assert.deepEqual(
    permitted,
    expected.map(
      ([, , src]) =>
        "'sha256-" + createHash("sha256").update(src.replace(/\r\n?/g, "\n")).digest("base64") + "'",
    ),
  );
  assert.match(html, /name="referrer" content="no-referrer"/);
  assert.match(html, /<body spellcheck="false" translate="no">/);
  assert.match(html, /Privates, nicht kommerzielles Projekt/);
});

test("Zusatzformeln werden je Fundstelle höchstens einmal berücksichtigt, auch bei Zeilenwechsel", () => {
  const d = sample();
  Object.assign(d.grades, { total: 4, method: 4, knowledge: 4, quality: 4 });
  d.notes = "Alex erfüllte die Aufgaben stets zu unserer\nvollen Zufriedenheit.";
  let r = review(d);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /Stufe 2/);
  d.notes = "Alex erfüllte die Aufgaben stets zur vollen Zufriedenheit.";
  assert.match(review(d).warnings[0], /Stufe 2/);
  d.notes = "Alex erfüllte die Aufgaben nicht zu unserer vollen Zufriedenheit.";
  assert.match(review(d).warnings[0], /verneinte/);
  assert.doesNotMatch(review(d).warnings[0], /Stufe/);
  d.notes = "Die Befragung zur Zufriedenheit der Gäste gehörte zum Aufgabengebiet.";
  assert.equal(review(d).warnings.length, 0);
  assert.equal(d.grades.total, 4);
});
test("Alle fünf eigenen deutschen Gesamtformeln werden als jeweilige Stufe erkannt", () => {
  for (let i = 1; i <= 5; i++) {
    const source = sample();
    source.grades.total = i;
    const d = sample();
    d.grades.total = i === 2 ? 3 : 2;
    d.notes = documents(source)[0].blocks.find((b) => b.text?.includes("Zufriedenheit")).text;
    assert.ok(review(d).warnings.some((w) => w.includes("Formulierung für Stufe " + i)));
  }
});

test("Katalogänderungen ersetzen gespeicherte Formulierungen nur nach Bestätigung", async () => {
  const pw = "Test-Entwurf mit Umlauten äöü";
  const encrypted = await api.seal(sample(), pw);
  const updated = JSON.parse(raw);
  updated.criteria.find((c) => c.id === "total").variants[1].de = "mit guten Ergebnissen";
  const revision = runInNewContext(sources.join("\n") + "\n;({unseal,documents})", {
    document: {
      getElementById: (id) =>
        id === "catalog" ? { textContent: JSON.stringify(updated) } : document.getElementById(id),
    },
    crypto,
    TextEncoder,
    TextDecoder,
    atob,
    btoa,
    Blob,
  });
  await assert.rejects(revision.unseal(encrypted, pw), /Wortlaut/);
  const result = await revision.unseal(encrypted, pw, () => true);
  assert.match(JSON.stringify(revision.documents(result)), /mit guten Ergebnissen/);
  assert.match(txt(await api.unseal(encrypted, pw)), /vollen Zufriedenheit/);
});

test("Daten und Lizenztexte sind auch ohne Netz vollständig vorhanden", () => {
  for (const id of ["mit", "esco"])
    assert.deepEqual(
      JSON.parse(rawById[id]),
      JSON.parse(readFileSync(new URL("../daten/" + id + ".json", import.meta.url), "utf8")),
    );
  const md = readFileSync(new URL("../THIRD_PARTY_NOTICES.md", import.meta.url), "utf8");
  assert.equal(api.mit.projects.length, 6);
  for (const p of api.mit.projects) {
    assert.ok(md.includes(p.ref) && md.includes(p.repo));
    const normalize = (s) => s.replace(/\s+/g, " ").trim();
    assert.ok(normalize(md).includes(normalize(p.licenseText)), p.repo);
  }
  // Der Baustein ist unverändert eingebettet und bringt die Lizenztexte seiner sechs Pakete mit.
  const bundle = readFileSync(new URL("../src/schutz.js", import.meta.url), "utf8"),
    licences = bundle.match(/\/\*!([\s\S]*?)\*\//)[1].trim(),
    flat = (s) => s.replace(/\s+/g, " ").trim();
  assert.ok(html.includes('<script id="schutz">\n' + bundle + "</script>"));
  assert.equal(licences.match(/^(?:@noble\/|@scure\/|age-encryption)\S* \d+\.\d+\.\d+$/gm).length, 6);
  assert.ok(flat(md).includes(flat(licences)));
  assert.ok(md.includes(api.esco.meta.credit) && md.includes(api.esco.meta.publication));
  assert.equal(Object.values(api.mit.topics).flat().length, 59);
  assert.match(api.criterionTerms("resilience"), /belastbarkeit/);
  assert.match(api.criterionTerms("learning"), /weiterbildung/);
});
test("Alle 300 Paare sind über Stufen, Varianten und Zeitformen tatsächlich erreichbar", () => {
  const d = sample();
  d.lang = "both";
  d.lead = true;
  d.extra = [...api.extraIds];
  assert.equal(api.active(d).length, 30);
  const seen = new Set();
  for (const kind of ["interim", "end"])
    for (const pronoun of ["name", "he", "she"])
      for (const grade of [1, 2, 3, 4, 5])
        for (const alt of [false, true]) {
          Object.assign(d, { kind, pronoun, alternatives: alt ? Object.keys(api.CRITERIA) : [] });
          for (const k of Object.keys(api.CRITERIA)) d.grades[k] = grade;
          const pages = documents(d);
          for (const en of [0, 1]) {
            const content = pages[en].blocks.map((x) => x.text).join(" ");
            assert.doesNotMatch(content, /~|undefined|null|[\[\]{}]|\.\./u);
            for (const k of api.active(d)) {
              const phrase = api.wording(d, k, en);
              assert.ok(phrase && content.includes(phrase), [k, grade, alt, kind, en, phrase].join(" "));
              seen.add([k, grade, alt].join("/"));
            }
          }
        }
  assert.equal(seen.size, 300);
});
test("Überschneidungen des Katalogs mit den kurzen Prüfformeln sind dokumentiert", () => {
  const signals = new Set(api.mit.cues.phrases.map((p) => p.phrase));
  const hits = [];
  for (const criterion of api.catalogue.criteria) {
    for (const v of criterion.variants) {
      for (const [variant, pair] of [
        ["A", v],
        ["B", v.alternative],
      ]) {
        for (const lang of ["de", "en"]) {
          if (signals.has(pair[lang])) hits.push([criterion.id, v.grade, variant, lang]);
        }
      }
    }
  }
  assert.deepEqual(
    hits,
    [1, 2, 3, 4].map((n) => ["total", n, "A", "de"]),
  );
});
test("Zusatzbewertungen bleiben optional, Führungsmerkmale an Führungsaufgaben gebunden", () => {
  const d = sample();
  assert.equal(api.active(d).length, 5);
  d.extra = ["delegation", "development", "communication"];
  assert.ok(review(d).errors.some((x) => x.includes("Kommunikation") && !x.includes("Delegation")));
  d.grades.communication = 2;
  d.grades.delegation = 1;
  assert.equal(review(d).errors.length, 0);
  assert.doesNotMatch(txt(d), /Entscheidungsspielraum/);
  d.lead = true;
  assert.match(txt(d), /Entscheidungsspielraum/);
  assert.ok(review(d).errors.some((x) => x.includes("Personalentwicklung")));
  d.qualified = false;
  assert.doesNotMatch(txt(d), /Entscheidungsspielraum|Informationen rechtzeitig/);
});
test("Deutsche, englische und negative Freitextsignale verändern keine Noten", () => {
  const d = sample();
  d.grades.total = 4;
  const original = JSON.stringify(d.grades);
  for (const cue of api.mit.cues.phrases) {
    d.notes = "Alex erledigte die Aufgaben " + cue.phrase + ".";
    if (cue.grade !== 4)
      assert.match(review(d).warnings.join(), new RegExp("Formulierung für Stufe " + cue.grade));
  }
  d.notes = "Alex erfüllte die Aufgaben durchweg zur vollsten Zufriedenheit.";
  assert.match(review(d).warnings.join(), /Formulierung für Stufe 1/);
  d.notes = "Alex arbeitete keineswegs stets zur vollsten Zufriedenheit.";
  assert.match(review(d).warnings.join(), /verneinte/);
  d.lang = "en";
  d.notesEn = "Alex performed the assigned duties consistently to an exceptionally high standard.";
  assert.match(review(d).warnings.join(), /Formulierung für Stufe 1/);
  d.notesEn = "Alex did not perform the assigned duties consistently to an exceptionally high standard.";
  assert.doesNotMatch(review(d).warnings.join(), /Formulierung für Stufe/);
  assert.equal(JSON.stringify(d.grades), original);
});
test("Suche findet Berufsbezeichnung, deutsche Umschrift, englisches Synonym, Bereich und Aufgaben", () => {
  const d = sample();
  const search = (q, scope = "all", tasks = false) => api.findProfiles(d, q, scope, tasks);
  assert.equal(search("", "all").length, 3139);
  assert.equal(search("", "esco").length, 3039);
  assert.equal(search("", "curated").length, 100);
  assert.equal(search("Data scientist", "esco")[0].row.de, "Datenwissenschaftler/Datenwissenschaftlerin");
  assert.equal(search("Datenwissenschaftler", "esco")[0].row.en, "data scientist");
  assert.equal(search("3D animator", "esco")[0].row.code, "2166.3.1");
  assert.equal(search("IT-Projektmanager", "esco")[0].row.en, "ICT project manager");
  assert.equal(search("künstliche erfundene Rolle xxxxxx").length, 0);
  assert.equal(search("Bueromanagement", "sector-training")[0].row.id, "trainingoffice");
  assert.equal(search("ERP", "curated")[0].row.id, "erp");
  assert.equal(search("Lieferantenstammdaten", "curated", true)[0].row.id, "procurement");
  const role = api.esco.roles.find((x) => x.code === "2166.3.1");
  assert.ok(search(role.aliasesEn[0], "esco").some((x) => x.row.id === role.id));
  const task = api.esco.skills[role.essential[0]];
  assert.ok(search(task.de, "esco", true).some((x) => x.row.id === role.id));
  d.library.push(api.fromRole(api.ROLES[0]));
  assert.equal(search("", "saved").length, 1);
  d.library = [];
  assert.equal(search("", "saved").length, 0);
});
test("Jedes ESCO-Profil hat eine einzeln übernehmbare DE/EN-Tätigkeit und eine stabile Quelle", () => {
  const d = api.blank();
  d.lang = "both";
  const grades = JSON.stringify(d.grades);
  for (const row of api.esco.roles) {
    const profile = api.asProfile(row, "esco");
    const index = profile.tasks.findIndex((t) => t.kind === "skill");
    assert.ok(index >= 0, row.code);
    api.applyProfile(d, 0, profile, [index], { title: true, replace: true });
    const job = d.jobs[0];
    assert.equal(job.role, row.de);
    assert.equal(job.roleEn, row.en);
    assert.equal(job.tasks, profile.tasks[index].de);
    assert.equal(job.tasksEn, profile.tasks[index].en);
    assert.deepEqual([...job.esco], ["occupation/" + row.id, profile.tasks[index].ref]);
  }
  assert.equal(JSON.stringify(d.grades), grades);
  assert.equal(d.skills, "");
});
test("ESCO-Nachweis bleibt bei Änderungen, eigener Bibliothek, verschlüsseltem Entwurf und Export erhalten", async () => {
  const d = sample();
  d.lang = "both";
  d.cover = true;
  const j = d.jobs[0],
    saved = { ...j },
    m = api.esco.meta;
  assert.doesNotMatch(txt(d), /ESCO/);
  const profile = api.asProfile(
    api.esco.roles.find((x) => x.code === "2166.3.1"),
    "esco",
  );
  const id = profile.tasks.findIndex((x) => x.kind === "skill");
  api.applyProfile(d, 0, profile, [id]);
  assert.equal(j.role, saved.role);
  assert.equal(j.tasks, saved.tasks + "\n" + profile.tasks[id].de);
  const first = j.tasks;
  api.applyProfile(d, 0, profile, [id]);
  assert.equal(j.tasks, first);
  assert.equal(j.esco.length, 1);
  j.tasks += " (bearbeitet)";
  const docs = documents(d);
  for (const index of [0, 2]) assert.ok(!JSON.stringify(docs[index]).includes(m.publication));
  for (const index of [1, 3]) assert.ok(JSON.stringify(docs[index]).includes(m.publication));
  const { from, to, ...item } = j;
  d.library = [item];
  d.extra = ["communication"];
  d.alternatives = ["communication"];
  d.grades.communication = 2;
  const pw = "Entwurf Prüfung 2026";
  const copy = await api.unseal(await api.seal(d, pw), pw);
  assert.ok(api.usesEsco(copy));
  assert.equal(JSON.stringify(copy), JSON.stringify(d));
  assert.equal(
    Buffer.from(await api.word(copy).arrayBuffer())
      .toString("utf8")
      .split(m.publication).length - 1,
    2,
  );
  const empty = api.blank();
  api.applyProfile(empty, 0, api.asProfile(copy.library[0], "saved"), [0], { title: true });
  assert.ok(api.usesEsco(empty));
  api.applyProfile(empty, 0, api.asProfile(api.catalogue.roles[1], "curated"), [0], {
    title: true,
    replace: true,
  });
  assert.equal(api.usesEsco(empty), false);
  empty.manualCredit = true;
  assert.ok(api.usesEsco(empty));
});
test("Wissen bleibt von Tätigkeiten getrennt und wird nur für Ausbildung angeboten", () => {
  const d = sample();
  d.lang = "both";
  const role = api.esco.roles.find((x) => x.code === "2166.3.1");
  const profile = api.asProfile(role, "esco");
  const k = profile.tasks.findIndex((t) => t.kind === "knowledge");
  assert.ok(k >= 0);
  const old = JSON.stringify(d.jobs);
  assert.throws(() => api.applyProfile(d, 0, profile, [k]));
  d.kind = "training";
  api.applyProfile(d, 0, profile, [k]);
  assert.equal(JSON.stringify(d.jobs), old);
  assert.equal(d.skills, profile.tasks[k].de);
  assert.equal(d.skillsEn, profile.tasks[k].en);
  assert.ok(txt(d).includes(api.esco.meta.publication));
  d.kind = "interim";
  assert.doesNotMatch(txt(d), /ESCO/);
});
test("Quellennachweis bleibt bei verdeckten ESCO-Feldern innerhalb des verschlüsselten Entwurfs", async () => {
  const d = sample();
  assert.ok(!("escoNotice" in api.draftPayload(d)));
  const p = api.asProfile(
    api.esco.roles.find((x) => x.code === "2166.3.1"),
    "esco",
  );
  const item = sample();
  api.applyProfile(item, 0, p, [p.tasks.findIndex((t) => t.kind === "skill")], { title: true });
  const { from, to, ...saved } = item.jobs[0];
  d.library.push(saved);
  const assertSource = () => {
    const payload = api.draftPayload(d);
    for (const key of ["publication", "version", "rights", "terms", "source", "de", "en"])
      assert.equal(payload.escoNotice[key], api.esco.meta[key]);
    assert.ok(!JSON.stringify(payload.content).includes(api.esco.meta.publication));
  };
  assertSource();
  const secret = "Nur für den Testentwurf";
  const sealed = await api.seal(d, secret);
  assert.doesNotMatch(sealed, /ESCO|European Commission|Mira Bergmann/);
  assert.equal((await api.unseal(sealed, secret)).library[0].role, saved.role);
  d.library = [];
  d.kind = "training";
  api.applyProfile(d, 0, p, [p.tasks.findIndex((t) => t.kind === "knowledge")]);
  d.kind = "end";
  assertSource();
});
test("Manuelle ESCO-Angabe bleibt nach Entfernung der automatischen Quelle in beiden Sprachen erhalten", () => {
  const d = sample();
  d.lang = "both";
  d.manualCredit = true;
  const p = api.asProfile(api.esco.roles[0], "esco");
  api.applyProfile(d, 0, p, [], { title: true });
  assert.equal(txt(d).split(api.esco.meta.publication).length - 1, 2);
  api.applyProfile(d, 0, api.asProfile(api.catalogue.roles[1], "curated"), [], { title: true });
  assert.equal(d.jobs[0].esco.length, 0);
  assert.equal(txt(d).split(api.esco.meta.publication).length - 1, 2);
  assert.equal(api.draftPayload(d).escoNotice.terms, api.esco.meta.terms);
});
test("Alte Entwürfe behalten ihre Noten. Fremde Felder und manipulierte Kennungen werden abgelehnt", () => {
  const old = JSON.parse(JSON.stringify(sample()));
  for (const key of ["schema", "extra", "alternatives", "manualCredit", "trainingSources"]) delete old[key];
  delete old.jobs[0].esco;
  for (const id of api.extraIds) delete old.grades[id];
  const d = api.validateDraft(api.upgradeLegacy(old));
  assert.equal(d.grades.total, 2);
  assert.equal(d.extra.length, 0);
  assert.equal(txt(d), txt(sample()));
  for (const patch of [
    { extra: ["__proto__"] },
    { alternatives: ["constructor"] },
    { schema: 17 },
    { trainingSources: ["unapproved"] },
    { extra: ["planning", "planning"] },
    { extra: ["total"] },
  ])
    assert.throws(() => api.validateDraft({ ...d, ...patch }));
  d.jobs[0].esco = ["https://example.com"];
  assert.throws(() => api.validateDraft(d));
});
