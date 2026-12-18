"""Build the DE/EN ESCO subset. No live calls unless --fetch is specified.

See docs/DATENBASIS.md for the pinned WorkMCP checkout and the reuse terms.
This service uses the ESCO classification of the European Commission.
"""
from __future__ import annotations

import argparse
import asyncio
from collections import Counter
import gzip
import hashlib
import json
from math import ceil
from pathlib import Path
import re
import subprocess
import sys
import unicodedata

from aufgaben import duty_pair, eligible

VERSION = "v1.2.1"
BASE = "https://ec.europa.eu/esco/api"
PIN = "84f463dbf72d61da1e6f80b5194d84e32f8e2a35"
N = 3039
SIZE = 80
LANGS = ("de", "en")
PREFIX = "http://data.europa.eu/esco/"
DEST = Path(__file__).resolve().parents[1] / "daten" / "esco.json"


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def use_workmcp(folder):
    folder = folder.resolve()

    def git(*args):
        return subprocess.check_output(["git", "-C", str(folder), *args], text=True).strip()

    check(git("rev-parse", "HEAD") == PIN, "Expected WorkMCP " + PIN)
    check(not git("status", "--porcelain", "--untracked-files=all", "--", "src"), "Dirty WorkMCP")
    sys.path.insert(0, str(folder / "src"))
    from workmcp.sources import esco
    check(Path(esco.__file__).resolve() == folder / "src/workmcp/sources/esco.py", "Wrong WorkMCP")
    return esco


def local_file(root, language, page):
    return root / f"{VERSION}-{language}-{SIZE}-{page:03d}.json.gz"


def page_rows(response, page, language, esco):
    rows, total = esco.normalize_search(response, language)
    results = response["_embedded"]["results"]
    check(total == N and len(rows) == len(results) == min(SIZE, N - page * SIZE),
          f"Unexpected count on page {language} {page}. Check selectedVersion.")
    return results


async def collect(root, esco):
    root.mkdir(exist_ok=True, parents=True)
    client = esco.HttpClient(timeout=90, min_interval=.8, retries=4, backoff=2,
                            user_agent="WorkMCP/0.1.0 (+https://github.com/GodModeAI2025/WorkMCP)")
    api = esco.EscoClient(client, esco.Settings(esco_base=BASE, esco_version=VERSION))
    try:
        for language in LANGS:
            for page in range(ceil(N / SIZE)):
                file = local_file(root, language, page)
                if file.exists():
                    continue
                params = api._params(type="occupation", language=language, limit=SIZE, offset=page,
                                     full="true", viewObsolete="false")
                response = await client.get_json(BASE + "/search", params=params)
                page_rows(response, page, language, esco)
                payload = compact(response).encode()
                temp = file.with_suffix(".tmp")
                temp.write_bytes(gzip.compress(payload, compresslevel=3, mtime=0))
                temp.replace(file)
                print(language, page + 1, "/", ceil(N / SIZE), flush=True)
    finally:
        await client.aclose()


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def identifier(uri, kind):
    short = uri.removeprefix(PREFIX + kind + "/")
    check(short != uri and re.fullmatch(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}", short),
          "Unexpected " + kind + " URI " + str(uri)[:128])
    return short


def clean(value):
    if not isinstance(value, str):
        return ""
    text = " ".join(unicodedata.normalize("NFC", value).split())
    if len(text) > 400 or re.search(r"[\x00-\x1f\u202a-\u202e\u2066-\u2069]|https?://|<[^>]+>", text):
        return ""
    return text


def project(row, language, esco, counters):
    check(row["status"] == "released" and row["className"] == "Occupation", "Unreleased occupation")
    check(any(link["uri"] == PREFIX + "concept-scheme/occupations"
              for link in row["_links"]["isInScheme"]), "Unknown concept scheme")
    norm = esco.normalize_occupation(row, language)
    key = identifier(norm["uri"], "occupation")
    title = clean(norm["titel"])
    check(title and title == clean(row["preferredLabel"].get(language)), key + ": title missing")
    check(re.fullmatch(r"\d{4}(?:\.\d+)*", norm["code"]), key + ": invalid code")
    # Reject WorkMCP language fallback here. Alternate labels are search terms only.
    original = (row.get("alternativeLabel") or {}).get(language) or []
    aliases = [clean(x) for x in norm["alternative_titel"] if x in original]
    aliases = sorted({x for x in aliases if x and x.casefold() != title.casefold()})
    related = {}
    for rel, field in (("hasEssentialSkill", "essential"), ("hasOptionalSkill", "optional")):
        links = row["_links"].get(rel) or []
        if not isinstance(links, list):
            links = [links]
        types = {x["uri"]: x.get("skillType") for x in links if "uri" in x}
        for item in norm[field + "_skills"]:
            uri, label = item["uri"], clean(item["titel"])
            typ = types.get(uri)
            if typ not in (PREFIX + "skill-type/skill", PREFIX + "skill-type/knowledge") or not label:
                counters[language + "UnknownOrEmpty"] += 1
                continue
            uid = identifier(uri, "skill")
            entry = (field, typ.split("/")[-1], label)
            check(uid not in related or related[uid] == entry, key + ": conflicting relation " + uid)
            related[uid] = entry
    return key, (title, norm["code"], aliases, related)


def read_language(root, language, esco, counters):
    roles = {}
    for page in range(ceil(N / SIZE)):
        data = json.loads(gzip.decompress(local_file(root, language, page).read_bytes()))
        for row in page_rows(data, page, language, esco):
            key, value = project(row, language, esco, counters)
            check(key not in roles, "Duplicate occupation " + key)
            roles[key] = value
    check(len(roles) == N, "Missing roles")
    return roles


def join_languages(de, en, counters):
    check(de.keys() == en.keys(), "Different DE/EN occupations")
    skills, roles, omitted = {}, [], set()
    for key in sorted(de, key=lambda uid: (de[uid][1], uid)):
        name, code, aliases, a = de[key]
        name_en, other_code, aliases_en, b = en[key]
        check(code == other_code, key + ": different occupation codes")
        role = dict(id=key, code=code, de=name, en=name_en, aliasesDe=aliases, aliasesEn=aliases_en,
                    essential=[], optional=[])
        # API result order differs between languages. Never join by array index.
        for uid in sorted(a.keys() | b.keys()):
            if uid not in a or uid not in b or a[uid][:2] != b[uid][:2]:
                counters["unpairedOrDifferentType"] += 1
                continue
            field, typ, label = a[uid]
            record = dict(id=uid, kind=typ, de=label, en=b[uid][2])
            if typ == "skill":
                if not eligible(record["en"]):
                    omitted.add(uid)
                    counters["unsuitableDutyLinks"] += 1
                    continue
                record["duty"] = duty_pair(label, record["en"])
            check(skills.setdefault(uid, record) == record, "Inconsistent labels " + uid)
            role[field].append(uid)
        roles.append(role)
    check(not omitted.intersection(skills), "Conflicting eligibility for the same ESCO concept")
    if omitted:
        counters["unsuitableDutyLabels"] = len(omitted)
    order = sorted(skills)
    indices = {uid: i for i, uid in enumerate(order)}
    for role in roles:
        for field in ("essential", "optional"):
            role[field] = [indices[uid] for uid in role[field]]
    return roles, [skills[uid] for uid in order]


def serialize(roles, skills, counters, date):
    meta = dict(version=VERSION, workMCP=PIN, retrieved=date, source=BASE + "/search",
                terms="https://esco.ec.europa.eu/en/use-esco/download/privacy-statement",
                credit="This service uses the ESCO classification of the European Commission.",
                publication="This publication uses the ESCO classification of the European Commission.",
                rights="© European Union", prefix=PREFIX,
                de="Bearbeiteter Auszug der europäischen Klassifikation. DE und EN über ESCO-Kennungen verknüpft, gefiltert, normalisiert und neu geordnet. Tätigkeiten für die Ausgabe sprachlich bearbeitet.",
                en="Adapted subset of the European classification. German and English linked by ESCO IDs, filtered, normalised and reordered. Duty wording edited for use in references.",
                excluded=dict(sorted(counters.items())))
    # One row per concept for reviewable diffs.
    def rows(values):
        return "[\n" + ",\n".join(compact(x) for x in values) + "\n]"
    return ('{\n"meta":' + compact(meta) + ',\n"roles":' + rows(roles)
            + ',\n"skills":' + rows(skills) + '\n}\n').encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workmcp", type=Path)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true", help="Download missing public ESCO pages")
    parser.add_argument("--write", action="store_true", help="Write instead of compare")
    parser.add_argument("--date", default="2026-12-18", help="Snapshot date YYYY-MM-DD")
    args = parser.parse_args()
    check(re.fullmatch(r"\d{4}-\d\d-\d\d", args.date), "Invalid date")
    check(not args.cache.resolve().is_relative_to(DEST.parents[1]), "Use a cache outside the repository")
    esco = use_workmcp(args.workmcp)
    if args.fetch:
        asyncio.run(collect(args.cache, esco))
    counters = Counter()
    de, en = [read_language(args.cache, lang, esco, counters) for lang in LANGS]
    roles, skills = join_languages(de, en, counters)
    check(len(roles) == N and len(skills) > 10000, "Incomplete import")
    blob = serialize(roles, skills, counters, args.date)
    print("DE/EN:", len(roles), "occupations,", dict(Counter(x["kind"] for x in skills)))
    print("Excluded:", dict(counters), "SHA-256:", hashlib.sha256(blob).hexdigest())
    if args.write:
        DEST.write_bytes(blob)
    else:
        check(blob == DEST.read_bytes(), "Catalogues differ. Inspect the sources before writing.")


if __name__ == "__main__":
    main()
