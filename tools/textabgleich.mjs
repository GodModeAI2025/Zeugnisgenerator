// Diagnostic only. Similarity is neither evidence of ownership nor a legal assessment.
import { readFile } from "node:fs/promises";
import { get } from "./github-blob.mjs";

const mode = process.argv[2];
if (!mode)
  throw Error(
    "Aufruf: node tools/textabgleich.mjs --github oder node tools/textabgleich.mjs <Git-Blob-Ordner>",
  );
const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const refs = await read("sources.json"),
  c = await read("../daten/katalog.json");
const source = async (path) => {
  const repo = Object.keys(refs).find((k) => Object.hasOwn(refs[k].files, path));
  return get(refs, mode, repo, path);
};
function strings(value) {
  if (typeof value === "string") return [value];
  if (!value || typeof value !== "object") return [];
  return Object.values(value).flatMap(strings);
}
function spans(sentences) {
  const result = new Set();
  for (const sentence of sentences) {
    const words =
      sentence
        .toLowerCase()
        .normalize()
        .replace(/%[^%]+%|\{[^}]+\}/g, " ")
        .match(/[\p{L}\d]+/gu) || [];
    for (let i = 0; i + 7 <= words.length; i++) result.add(words.slice(i, i + 7).join(" "));
  }
  return result;
}
for (const lang of ["de", "en"]) {
  const external = strings(JSON.parse(await source("i18n/" + lang + ".json")).form);
  if (lang === "de") {
    external.push(
      ...(await source("zeugnissprache.csv"))
        .trim()
        .split(/\r?\n/)
        .map((x) => x.split(";")[1]),
    );
    external.push(
      ...Array.from((await source("config/texts.php")).matchAll(/^\s*\d+\s*=>\s*'([^']+)'/gm), (x) => x[1]),
    );
    external.push(...strings(JSON.parse(await source("codes.json"))));
  }
  const texts = c.criteria.flatMap((x) => x.variants.flatMap((v) => [v[lang], v.alternative[lang]]));
  const rendered = texts.flatMap((x) =>
    ["$1", "$2"].map((group) => x.replace(/\[([^/\]]+)\/([^\]]+)\]/gu, group)),
  );
  const own = spans(rendered.concat(c.roles.flatMap((r) => r.tasks.map((t) => t[lang])))),
    upstream = spans(external);
  console.log(lang.toUpperCase(), {
    own: own.size,
    upstream: upstream.size,
    sharedSevenWordSpans: [...own].filter((x) => upstream.has(x)).length,
  });
}
