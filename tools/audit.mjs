// Compare the pinned catalogues without running third-party code or redistributing it.
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import assert from "node:assert/strict";

const refs = JSON.parse(await readFile(new URL("sources.json", import.meta.url), "utf8"));
const offline = process.argv[2];
if (!offline)
  throw Error("Aufruf: node tools/audit.mjs --github oder node tools/audit.mjs <Ordner mit Git-Blobs>");
async function get(repo, path) {
  const { ref, files } = refs[repo];
  const hash = files[path];
  assert.match(hash, /^[a-f0-9]{40}$/);
  let bytes;
  if (offline === "--github") {
    const url = "https://raw.githubusercontent.com/" + repo + "/" + ref + "/" + path;
    const r = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "error" });
    if (!r.ok) throw Error(url + " HTTP " + r.status);
    bytes = Buffer.from(await r.arrayBuffer());
  } else {
    bytes = await readFile(join(offline, hash));
  }
  const digest = createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes)
    .digest("hex");
  assert.equal(digest, hash, "Datei weicht ab: " + repo + "/" + path);
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}
const data = {};
for (const repo of Object.keys(refs)) {
  for (const path of Object.keys(refs[repo].files)) {
    const content = await get(repo, path);
    if (path.startsWith("LICENSE")) {
      assert.match(content, /MIT License/i);
      assert.match(content.replace(/\s+/g, " "), /permission notice shall be included/i);
    } else data[path] = content;
  }
}
function duplicates(rows) {
  const groups = new Map();
  for (const [k, v] of rows) {
    if (!groups.has(v)) groups.set(v, []);
    groups.get(v).push(k);
  }
  return [...groups.values()].filter((g) => g.length > 1);
}
function profile(rows) {
  return {
    entries: rows.length,
    distinct: new Set(rows.map((r) => r[1])).size,
    duplicates: duplicates(rows),
  };
}
function variants(lang) {
  const { form } = JSON.parse(data["i18n/" + lang + ".json"]);
  const result = [];
  for (const [section, group] of Object.entries(form)) {
    if (!section.endsWith("Variants")) continue;
    for (const [grade, texts] of Object.entries(group)) {
      if (typeof texts !== "object") continue;
      for (const [k, v] of Object.entries(texts)) {
        assert.equal(typeof v, "string");
        result.push([[section, grade, k].join("."), v]);
      }
    }
  }
  return result;
}
const de = variants("de"),
  en = variants("en");
assert.deepEqual(de.map((r) => r[0]).sort(), en.map((r) => r[0]).sort());
const sectionCounts = {};
for (const [key] of de) {
  const group = key.split(".")[0];
  sectionCounts[group] = (sectionCounts[group] || 0) + 1;
}
const blocks = data["config/texts.php"].split(/'subject'\s*=>\s*'/).slice(1);
const php = blocks.flatMap((block) => {
  const title = block.split("'")[0];
  return [...block.matchAll(/^\s*(\d+)\s*=>\s*'([^']+)'/gm)].map(([, grade, t]) => [title + "." + grade, t]);
});
assert.equal(php.length, blocks.length * 4);
function normalized(s) {
  return s
    .toLowerCase()
    .replace(/%[^%]+%|\{[^}]+\}(es|er|en|e)?/g, "_")
    .replace(/\s+/g, " ")
    .trim();
}
const normalizedPHP = new Set(php.map((r) => normalized(r[1])));
const overlaps = de.filter((r) => normalizedPHP.has(normalized(r[1]))).length;
const csv = data["zeugnissprache.csv"]
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    const fields = line.split(";");
    assert.equal(fields.length, 3);
    return fields;
  });
const codes = JSON.parse(data["codes.json"]);
const cases = data["testakten/TESTFALL-MATRIX.md"].split("\n").filter((line) => /^\|\s*\d/.test(line));
const report = {
  purnama: { de: profile(de), en: profile(en), sectionCounts, matchingKeys: de.length },
  verfriemelt: { criteria: blocks.length, ...profile(php), matchingGermanKeysAfterNormalization: overlaps },
  akleemans: {
    categories: new Set(csv.map((r) => r[0])).size,
    ...profile(csv.map(([k, t, g]) => [k + "." + g, t])),
  },
  dach: {
    entries: codes.length,
    categories: new Set(codes.map((c) => c.category)).size,
    phrases: new Set(codes.map((c) => c.phrase)).size,
    warnings: codes.filter((c) => c.isRedFlag === true).length,
  },
  klotzkette: { cases: cases.length },
};
console.log(JSON.stringify(report, null, 2));
