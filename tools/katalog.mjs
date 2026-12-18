// Aktualisiert nur den Datenblock in der offline startbaren HTML-Datei.
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const target = new URL("../index.html", import.meta.url);
const html = await readFile(target, "utf8");
const catalogue = JSON.parse(await readFile(new URL("../daten/katalog.json", import.meta.url), "utf8"));
const steps = [1, 2, 3, 4, 5];
const checkText = (t) =>
  assert.ok(
    typeof t === "string" && t.trim() && !/[\[\]]/.test(t.replace(/\[[^/\[\]]+\/[^/\[\]]+\]/gu, "")),
    "Leerer oder ungültiger Text: " + t,
  );
const checkPair = (o) => {
  checkText(o.de);
  checkText(o.en);
};
assert.equal(catalogue.version, 1);
assert.deepEqual(
  catalogue.grades.map((g) => g.grade),
  steps,
);
catalogue.grades.forEach((g) => checkText(g.label));
assert.deepEqual(
  catalogue.criteria.map((c) => c.id),
  ["knowledge", "method", "quality", "leadership", "conduct", "total"],
);
for (const c of catalogue.criteria) {
  checkText(c.label);
  assert.deepEqual(
    c.variants.map((v) => v.grade),
    steps,
  );
  c.variants.forEach(checkPair);
  for (const lang of ["de", "en"]) {
    const unique = new Set(c.variants.map((v) => v[lang].toLowerCase().trim().replace(/\s+/g, " ")));
    assert.equal(unique.size, 5, "Doppelte Stufen in " + c.id + "/" + lang);
  }
}
assert.ok(catalogue.roles.length > 0);
assert.equal(new Set(catalogue.roles.map((r) => r.id)).size, catalogue.roles.length);
for (const r of catalogue.roles) {
  checkText(r.id);
  checkPair(r);
  assert.ok(r.tasks.length);
  r.tasks.forEach(checkPair);
}
const block = /<script type="application\/json" id="catalog">([\s\S]*?)<\/script>/;
const current = html.match(block);
assert.ok(current, "Datenblock fehlt");
const replacement = JSON.stringify(catalogue, null, 2).replaceAll("<", "\\u003c");
if (process.argv[2] === "--write") {
  await writeFile(
    target,
    html.replace(
      block,
      () => '<script type="application/json" id="catalog">\n' + replacement + "\n</script>",
    ),
  );
} else {
  assert.deepEqual(
    JSON.parse(current[1]),
    catalogue,
    "Katalog geändert. Mit --write die HTML-Datei aktualisieren.",
  );
}
console.log(
  "Katalog geprüft · " +
    catalogue.criteria.length * steps.length +
    " Bewertungspaare · " +
    catalogue.roles.length +
    " Berufsbilder · " +
    catalogue.roles.reduce((n, r) => n + r.tasks.length, 0) +
    " Aufgabenpaare",
);
