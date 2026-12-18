import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const raw = html.match(/<script type="application\/json" id="catalog">([\s\S]*?)<\/script>/)[1];
const document = {
  getElementById(id) {
    assert.equal(id, "catalog");
    return { textContent: raw };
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
    "\n;({blank,sample,documents,review,parseCSV,seal,unseal,word,fromRole,ROLES,LEVELS,CRITERIA,TYPES,GROUPS,validateDraft})",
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
  assert.equal(api.ROLES.length, 10);
  for (const role of api.ROLES) {
    const job = api.fromRole(role);
    assert.equal(job.tasks.split("\n").length, 3);
    assert.equal(job.tasksEn.split("\n").length, 3);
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
    html,
    /<script[^>]+src=|\bfetch\s*\(|XMLHttpRequest|navigator.sendBeacon|localStorage|indexedDB|sessionStorage|WebSocket/,
  );
  assert.match(html, /connect-src 'none'/);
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
  updated.criteria.find(c => c.id === "total").variants[1].de = "mit guten Ergebnissen";
  const revision = runInNewContext(sources.join("\n") + "\n;({unseal,documents})", {
    document: { getElementById: () => ({textContent: JSON.stringify(updated)}) },
    crypto, TextEncoder, TextDecoder, atob, btoa, Blob,
  });
  await assert.rejects(revision.unseal(encrypted, pw), /Wortlaut/);
  const result = await revision.unseal(encrypted, pw, () => true);
  assert.match(JSON.stringify(revision.documents(result)), /mit guten Ergebnissen/);
  assert.match(txt(await api.unseal(encrypted, pw)), /vollen Zufriedenheit/);
});
