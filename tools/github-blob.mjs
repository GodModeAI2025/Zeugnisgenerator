// Never execute upstream code. Verify the raw Git blob before decoding text.
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import assert from "node:assert/strict";

export async function get(refs, offline, repo, path) {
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
