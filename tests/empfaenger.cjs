// Austausch mit bestimmten Personen: vollständiger Weg, Störfälle und Angriffe. Nur erfundene Daten.
// BROWSER=chromium|webkit|firefox, optional BROWSER_PATH. Jeder Lauf prüft file:// und http://127.0.0.1.
const playwright = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const zlib = require("node:zlib");

const name = process.env.BROWSER || "chromium";
const PURPOSE = "zeugnisgenerator/entwurf/1";
const passwords = { a: "Fiktives Passwort A 01", b: "Fiktives Passwort B 02", c: "Fiktives Passwort C 03" };

// Einfarbiges PNG mit 16.000 x 16.000 Pixeln in rund 31 kB
function hugeLogo() {
  const u32 = (n) => Buffer.from([n >>> 24, n >>> 16, n >>> 8, n]);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    return Buffer.concat([u32(data.length), body, u32(zlib.crc32(body))]);
  };
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", Buffer.concat([u32(16000), u32(16000), Buffer.from([1, 0, 0, 0, 0])])),
    chunk("IDAT", zlib.deflateSync(Buffer.alloc(2001 * 16000))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

(async () => {
  const root = await fs.mkdtemp(path.join(process.env.TEST_OUTPUT || os.tmpdir(), "empfaenger-"));
  console.log("Testausgaben", root);
  const html = await fs.readFile(path.join(__dirname, "../index.html"));
  const server = http.createServer((req, res) =>
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(html),
  );
  await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
  const browser = await playwright[name].launch({
    executablePath:
      process.env.BROWSER_PATH || (name === "chromium" && process.env.CHROMIUM_PATH) || undefined,
  });
  const errors = [];

  // Jede Person arbeitet in einem eigenen Browserprofil.
  async function person(url, lang = "de") {
    const context = await browser.newContext({
      acceptDownloads: true,
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (e) => {
      // Firefox protokolliert den Abbruch bei der absichtlich beschädigten Datei selbst.
      if (e.type() === "error" && !/ReadableStream.*invalid tag/.test(e.text())) errors.push(e.text());
    });
    page.on("dialog", (d) => (p.refuse ? d.dismiss() : d.accept()));
    await page.goto(url);
    if (lang === "en") await page.locator('[data-do="lang"][data-k="en"]').click();
    // Klickt jeden neuen Haken und Knopf mit Folgen sofort an, wie der zweite Tipp eines Doppeltipps.
    await page.evaluate(() => {
      window.early = [];
      new MutationObserver((list) => {
        for (const node of list.flatMap((x) => [...x.addedNodes]))
          for (const x of node.querySelectorAll?.(
            '.exchange [type="checkbox"], [data-do="removePartner"], [data-do="accept"]',
          ) || []) {
            const start = performance.now(),
              was = x.checked,
              seen = { what: x.id || x.dataset.do || "partner", reacts: !x.matches(":disabled") };
            if (!seen.reacts) x.click();
            seen.reacts ||= x.checked !== was;
            early.push(seen);
            const wait = () =>
              x.matches(":disabled") ? setTimeout(wait, 10) : (seen.waited = performance.now() - start);
            wait();
          }
      }).observe(modal, { childList: true, subtree: true });
    });
    const p = {
      page,
      refuse: false,
      downloads: 0,
      click: (key) => page.locator(`[data-do="${key}"]`).first().click(),
      text: () => page.locator("dialog").innerText(),
      paper: () => page.locator("#papers").innerText(),
      draft: () => page.evaluate(() => JSON.stringify([draft, basis, dirty])),
      put: (id, files) => page.locator("#" + id).setInputFiles(files),
      async open(key) {
        if (await page.locator("dialog").isVisible()) await p.click("close");
        await p.click("files");
        await p.click("people");
        await p.click(key);
      },
      async save(key, target) {
        const pending = page.waitForEvent("download");
        await p.click(key);
        const file = await pending;
        await file.saveAs(target);
        return file.suggestedFilename();
      },
      async fails(key, pattern) {
        const before = await p.draft(),
          count = p.downloads;
        if (key) await p.click(key);
        await page.locator("#error:visible").waitFor();
        assert.match(await page.locator("#error").innerText(), pattern);
        assert.equal(await p.draft(), before, "Fehler ändert den Entwurf");
        assert.equal(p.downloads, count, "Fehler löst einen Download aus");
        assert.equal(await page.locator("#progress").innerText(), "");
        if (key)
          assert.equal(
            await page.evaluate(() => document.activeElement.dataset.do),
            key,
            "Fokus nach der Meldung",
          );
      },
    };
    page.on("download", () => p.downloads++);
    return p;
  }

  async function run(origin, url) {
    const dir = path.join(root, origin);
    await fs.mkdir(dir);
    const at = (file) => path.join(dir, file);
    const a = await person(url),
      b = await person(url, "en");

    // Schlüsseldatei anlegen
    async function makeKey(p, who, [short, unequal, risk]) {
      await p.open("newKey");
      assert.match(await p.text(), /Schlüssel weg heißt Entwurf weg|Lose the key and you lose the draft/);
      await p.page.fill("#pw", "kurz");
      await p.fails("createKey", short);
      await p.page.fill("#pw", passwords[who]);
      await p.page.fill("#pw2", "anders");
      await p.fails("createKey", unequal);
      await p.page.fill("#pw2", passwords[who]);
      await p.fails("createKey", risk);
      await p.page.locator("#risk").check();
      await p.click("createKey");
      await p.page.locator('[data-do="keepSecret"]').waitFor();
      assert.ok(await p.page.locator('[data-do="keepPublic"]').isDisabled());
      const secret = await p.save("keepSecret", at(who + ".age"));
      assert.match(await p.page.locator("#progress").innerText(), /Download gestartet|Download started/);
      const open = await p.save("keepPublic", at(who + ".txt"));
      assert.match(secret, /^Schluessel-geheim-\d{4}-\d\d-\d\d-\d{6}\.age$/);
      assert.equal(open, secret.replace("geheim", "oeffentlich").replace(".age", ".txt"));
      assert.doesNotMatch(await fs.readFile(at(who + ".age"), "latin1"), /geheim1\.|AGE-SECRET|age1pq1/);
      assert.doesNotMatch(await fs.readFile(at(who + ".txt"), "latin1"), /geheim1\.|AGE-SECRET/);
      const print = await p.page.locator(".fingerprint").innerText();
      assert.match(print, /^([0-9a-f]{4} ){7}[0-9a-f]{4}$/);
      await p.click("close");
      assert.equal(await p.page.evaluate(() => held), null);
      assert.equal(await p.page.locator("#dialogbody").innerHTML(), "");
      return print;
    }
    const printA = await makeKey(a, "a", [/Mindestens zwölf/, /stimmen nicht überein/, /Bestätige zuerst/]);
    const printB = await makeKey(b, "b", [/at least twelve/, /do not match/, /First confirm/]);
    const c = await a.page.evaluate(async (pw) => {
      const made = await Schutz.newCard(pw);
      return { public: made.public, print: made.print, file: [...made.file] };
    }, passwords.c);
    await fs.writeFile(at("c.txt"), c.public);
    await fs.writeFile(at("c.age"), Buffer.from(c.file));

    // Fingerabdruck und öffentliche Datei später aus der geheimen Datei erneut abrufen
    async function showKey(p, who, print, [noKey, wrong]) {
      await p.click("files");
      await p.click("people");
      const menu = await p.page.locator("dialog .option").evaluateAll((all) => all.map((x) => x.dataset.do));
      assert.deepEqual(menu, ["newKey", "myKey", "send", "receive"]);
      await p.click("myKey");
      await p.fails("openKey", noKey);
      await p.put("ownKey", at(who + ".age"));
      await p.page.fill("#pw", "falsch");
      await p.fails("openKey", wrong);
      await p.page.fill("#pw", passwords[who]);
      await abort(p, "ownKey");
      const { usable, focus } = await p.page.evaluate(() => {
        $('[data-do="openKey"]').click();
        return {
          usable: [...modal.querySelectorAll("button, input")]
            .filter((x) => !x.matches(":disabled"))
            .map((x) => x.dataset.do || x.id),
          focus: document.activeElement.id,
        };
      });
      assert.deepEqual(usable, ["close"]);
      assert.equal(focus, "modal", "Fokus während der Rechnung");
      await p.page.locator('[data-do="keepPublic"]').waitFor();
      assert.equal(await p.page.locator(".fingerprint").innerText(), print);
      assert.deepEqual(
        await p.page.evaluate(() => Object.keys(held)),
        ["public", "stamp"],
        "Der geheime Teil bleibt nicht liegen",
      );
      const again = await p.save("keepPublic", at(who + "-erneut.txt"));
      assert.match(again, /^Schluessel-oeffentlich-\d{4}-\d\d-\d\d-\d{6}\.txt$/);
      assert.deepEqual(await fs.readFile(at(who + "-erneut.txt")), await fs.readFile(at(who + ".txt")));
      assert.match(
        await p.page.locator("#progress").innerText(),
        /Datei vor dem Schließen prüfen|Check the file before closing/,
      );
      await p.click("close");
      assert.equal(await p.page.evaluate(() => held), null);
      assert.equal(await p.page.locator("#dialogbody").innerHTML(), "");
    }
    await showKey(a, "a", printA, [/Wähle deine geheime Schlüsseldatei/, /Passwort der Schlüsseldatei/]);
    await showKey(b, "b", printB, [/Select your secret key file/, /password for the key file is wrong/]);

    // Fremder Text steht nur im sichtbaren Rahmen, davor eine Beschriftung der App.
    async function framed(p, root, labels) {
      const seen = await p.page.locator(root).evaluate((box) => {
        const copy = box.cloneNode(true),
          all = [...box.querySelectorAll("bdi")];
        copy.querySelectorAll("bdi").forEach((x) => x.remove());
        return {
          rest: copy.textContent,
          labels: all.map((x) => x.previousSibling?.data?.trim().split(" ").pop()),
          bare: all.filter((x) => {
            const s = getComputedStyle(x);
            return !(
              s.borderTopStyle === "solid" &&
              parseFloat(s.borderTopWidth) >= 1 &&
              s.contain === "paint"
            );
          }).length,
          cut: all.filter((x) => x.scrollWidth > x.clientWidth + 1).length,
          over: modal.scrollWidth - modal.clientWidth,
        };
      });
      assert.deepEqual(seen.labels, labels, "Beschriftung vor dem fremden Text");
      assert.equal(seen.bare, 0, "Fremder Text ohne sichtbaren Rahmen");
      assert.doesNotMatch(seen.rest, /Demo|Stimmt überein|\.txt/, "Fremder Text außerhalb des Rahmens");
      assert.equal(seen.cut, 0, "Fremder Text abgeschnitten");
      assert.ok(seen.over <= 1, "Überlauf um " + seen.over + " px");
    }
    // Abgebrochene Dateiauswahl. In Chrome bricht der Browser selbst ab, sonst löst der Test dasselbe Ereignis aus.
    async function abort(p, ...ids) {
      // Die Wartezeit nach dem Öffnen ändert sonst zwischendurch disabled.
      await p.page.locator("#dialogbody :disabled").first().waitFor({ state: "detached" });
      const state = () =>
        p.page.evaluate(() => [
          modal.open,
          Boolean(held),
          $("#dialogbody").innerHTML,
          ...[...modal.querySelectorAll("input")].map((x) => [x.value, x.checked, x.files?.length]),
        ]);
      const before = await state();
      for (const id of ids) {
        const field = p.page.locator("#" + id);
        if (name === "chromium") {
          const cdp = await p.page.context().newCDPSession(p.page);
          await cdp.send("Page.setInterceptFileChooserDialog", { enabled: true, cancel: true });
          await field.evaluate((x) => {
            window.aborted = new Promise((done) =>
              x.addEventListener("cancel", () => done(), { once: true }),
            );
          });
          await field.click();
          await p.page.evaluate(() => window.aborted);
          await cdp.send("Page.setInterceptFileChooserDialog", { enabled: false });
          await cdp.detach();
        } else await field.dispatchEvent("cancel", { bubbles: true });
        assert.deepEqual(await state(), before, "Abgebrochene Dateiauswahl: " + id);
      }
    }

    // Verschlüsseln und unterschreiben
    await a.page.locator('[data-field="name"]').fill("Demokunde 01");
    await a.page.locator('[data-field="company"]').fill("Demofirma 01");
    const sentPaper = await a.paper(),
      sentDraft = await a.draft();
    await a.open("send");
    assert.match(await a.text(), /Ohne ihn kannst du die Datei selbst nicht mehr öffnen/);
    assert.match(await a.text(), /Schlüssel weg heißt Entwurf weg/);
    assert.match(await a.text(), /keine qualifizierte elektronische Signatur/);
    await a.fails("sendDraft", /mindestens eine öffentliche Datei/);
    await a.put("partnerFiles", at("a.age"));
    await a.fails(null, /keine öffentliche Schlüsseldatei. Datei: a\.age/);
    const halves = (await fs.readFile(at("b.txt"), "utf8")).split("\n");
    const file = (name, text) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) });
    await a.put("partnerFiles", [
      file("b.txt", halves.join("\n")),
      file("halb-" + "W".repeat(90) + ".txt", halves[0]),
    ]);
    await a.fails(null, /unvollständig.* Datei:\s*halb-W+\.txt/);
    await framed(a, "#error", ["Datei:"]);
    assert.equal(await a.page.locator(".partner").count(), 0, "Auswahl gilt ganz oder gar nicht");
    await a.put("partnerFiles", file("kaputt.txt", halves[0].slice(0, -9) + "qqqqqqqqq\n" + halves[1]));
    await a.fails(null, /beschädigt/);
    // Mailprogramme hängen Leerzeichen ans Zeilenende.
    const spaced = (text) => text.replaceAll("\n", " \t \r\n");
    await a.put("partnerFiles", file("leerzeichen.txt", spaced(halves.join("\n"))));
    await a.page.locator(".partner, #error:visible").first().waitFor();
    assert.deepEqual(
      await a.page.locator(".partner .fingerprint").allInnerTexts(),
      [printB],
      "Leerzeichen am Zeilenende",
    );
    await a.put("partnerFiles", [at("b.txt"), at("c.txt")]);
    await a.page.locator(".partner").nth(1).waitFor();
    await a.put("partnerFiles", at("b.txt"));
    assert.deepEqual(await a.page.locator(".partner .fingerprint").allInnerTexts(), [printB, c.print]);
    await framed(a, "#partners", ["Datei:", "Datei:"]);
    await a.page.locator(".partner").nth(0).locator("input").check();
    await a.fails("sendDraft", /Vergleiche zuerst den Fingerabdruck/);
    // Nach „Entfernen“ rückt die nächste Person nach. Der zweite Klick darf sie nicht treffen.
    await a.page.locator('[data-do="removePartner"]').nth(1).click({ trial: true });
    await a.page.evaluate(() => {
      const [first, second] = modal.querySelectorAll('[data-do="removePartner"]');
      second.click();
      first.click();
    });
    assert.deepEqual(await a.page.locator(".partner .fingerprint").allInnerTexts(), [printB]);
    await a.fails("sendDraft", /Wähle deine geheime Schlüsseldatei/);
    await a.put("ownKey", at("a.txt"));
    await a.page.fill("#pw", passwords.a);
    await a.fails("sendDraft", /keine geheime Schlüsseldatei/);
    await a.put("ownKey", { name: "gross.age", mimeType: "", buffer: Buffer.alloc(20000) });
    await a.fails("sendDraft", /keine geheime Schlüsseldatei/);
    const brokenKey = await fs.readFile(at("a.age"));
    brokenKey[brokenKey.length - 20] ^= 1;
    await a.put("ownKey", { name: "defekt.age", mimeType: "", buffer: brokenKey });
    await a.fails("sendDraft", /geheime Schlüsseldatei ist beschädigt/);
    await a.put("ownKey", at("a.age"));
    await a.page.fill("#pw", "falsch");
    await a.fails("sendDraft", /Passwort der Schlüsseldatei stimmt nicht/);
    await a.page.fill("#pw", passwords.a);
    assert.match(await a.save("sendDraft", at("entwurf.age")), /^Entwurf-\d{4}-\d\d-\d\d-\d{6}\.age$/);
    assert.equal(await a.draft(), sentDraft, "Verschlüsseln verändert den Entwurf nicht");
    assert.equal(await a.page.locator("#dialogbody").innerHTML(), "");
    assert.match(await a.page.locator("#toast").innerText(), /Download gestartet/);
    const raw = await fs.readFile(at("entwurf.age"), "latin1");
    assert.match(raw, /^age-encryption\.org\/v1\n/);
    assert.equal(raw.match(/^-> mlkem768x25519 /gm).length, 2, "Person B und der eigene Schlüssel");
    assert.doesNotMatch(raw, /Demo|pruef1\.|geheim1\./);

    async function fillSend(p, who, ...partners) {
      await p.open("send");
      await p.put(
        "partnerFiles",
        partners.map((x) => at(x + ".txt")),
      );
      for (const i of partners.keys()) await p.page.locator(".partner input").nth(i).check();
      await p.put("ownKey", at(who + ".age"));
      await p.page.fill("#pw", passwords[who]);
    }
    // Ohne eigenen Schlüssel bleibt die Datei für die verfassende Person zu.
    await fillSend(a, "a", "b");
    await a.page.locator("#self").uncheck();
    await abort(a, "partnerFiles", "ownKey");
    await a.save("sendDraft", at("nur-b.age"));

    // Während der Rechnung ist nur „Schließen“ bedienbar. Sonst bekäme jemand die Datei, der schon entfernt ist.
    await a.page.setViewportSize({ width: 1280, height: 1700 });
    for (const wait of [0, 200]) {
      await fillSend(a, "a", "b", "c");
      const spot = await a.page.locator('[data-do="removePartner"]').nth(1).boundingBox();
      const pending = a.page.waitForEvent("download");
      const usable = await a.page.evaluate(() => {
        window.removed = 0;
        new MutationObserver(() => window.removed++).observe($("#partners"), { childList: true });
        $('[data-do="sendDraft"]').click();
        return [...modal.querySelectorAll("button, input")]
          .filter((x) => !x.matches(":disabled"))
          .map((x) => x.dataset.do || x.id || "compared");
      });
      await new Promise((done) => setTimeout(done, wait));
      await a.page.mouse.click(spot.x + 8, spot.y + spot.height / 2);
      await (await pending).saveAs(at("gesperrt.age"));
      assert.equal(await a.page.evaluate(() => window.removed), 0, "Entfernen wirkt während der Rechnung");
      assert.deepEqual(usable, ["close"]);
      const stanzas = (await fs.readFile(at("gesperrt.age"), "latin1")).match(/^-> mlkem768x25519 /gm);
      assert.equal(stanzas.length, 3);
      await a.page.locator("dialog").waitFor({ state: "hidden" });
    }
    await a.page.setViewportSize({ width: 1280, height: 900 });

    // Öffnen: Störfälle, danach der richtige Weg auf Englisch
    async function read(p, who, draftFile, password = passwords[who]) {
      await p.open("receive");
      await p.put("sealed", draftFile);
      await p.put("ownKey", at(who + ".age"));
      await p.page.fill("#pw", password);
    }
    await read(a, "a", at("nur-b.age"));
    await abort(a, "sealed", "ownKey");
    await a.fails("openSigned", /nicht für deinen Schlüssel verschlüsselt/);
    await b.open("receive");
    await b.fails("openSigned", /Select an encrypted draft/);
    await read(b, "b", at("entwurf.age"), "wrong");
    await b.fails("openSigned", /password for the key file is wrong/);
    await read(b, "c", at("entwurf.age"));
    await b.fails("openSigned", /not encrypted for your key/);
    await read(b, "b", at("b.age"));
    await b.fails("openSigned", /key file, not a draft/);
    await read(b, "b", { name: "Entwurf.zgn", mimeType: "", buffer: Buffer.from('{"format":"ZGN1"}') });
    await b.fails("openSigned", /carries no signature/);
    const broken = Buffer.from(raw, "latin1");
    broken[broken.length - 20] ^= 1;
    await read(b, "b", { name: "beschaedigt.age", mimeType: "", buffer: broken });
    await b.fails("openSigned", /^The draft is damaged/);

    const result = async (p) => {
      await p.click("openSigned");
      await p.page.locator("#received .hint").waitFor();
      return p.page.locator("#received").innerText();
    };
    const pick = async (p, file, pattern) => {
      await p.put("expected", file);
      await p.page.locator("#received .hint", { hasText: pattern }).waitFor();
      return p.page.locator("#received").innerText();
    };
    const untouched = await b.draft();
    await read(b, "b", at("entwurf.age"));
    let shown = await result(b);
    assert.match(shown, /Valid signature, unknown sender/);
    assert.match(shown, /not a qualified electronic signature/);
    assert.ok(shown.includes(printA), "Fingerabdruck wie beim Anlegen der Schlüsseldatei");
    assert.match(shown, /names no predecessor/);
    assert.match(shown, /reference for “Demokunde 01”\s+Company according to the file: “Demofirma 01”/);
    await framed(b, "#received", ["for", "file:"]);
    await abort(b, "expected");
    await b.fails("accept", /Compare the fingerprint first/);
    shown = await pick(b, at("c.txt"), /Warning, no match/);
    assert.ok(shown.includes(printA) && shown.includes(c.print));
    assert.equal(await b.page.locator('[data-do="accept"]').count(), 0);
    assert.equal(await b.draft(), untouched);
    await b.put("expected", file("kein-schluessel.txt", "nichts"));
    await b.fails(null, /not a public key file/);
    assert.equal(
      await b.page.locator("#received").innerHTML(),
      "",
      "Inhalt und Knopf verschwinden gemeinsam",
    );
    await pick(b, file("a.txt", spaced(await fs.readFile(at("a.txt"), "utf8"))), /^\s*Match\./);
    await b.page.locator("#compared").check();
    await abort(b, "expected");
    assert.equal(await b.draft(), untouched, "Vor dem Übernehmen ändert sich nichts");
    // Der zweite Tipp eines Doppeltipps landet noch im Dialog. Auf der Seite dahinter träfe er je nach
    // Fenstergröße einen Haken. Bis dahin darf auch die Rückfrage zu ungesicherten Änderungen nicht kommen.
    const inside = await b.page.locator('[data-do="accept"]:enabled').evaluate(
      (button) =>
        new Promise((done) => {
          button.scrollIntoView({ block: "nearest" });
          const { x, y, width, height } = button.getBoundingClientRect();
          setTimeout(() => {
            const hit = document.elementFromPoint(x + width / 2, y + height / 2);
            hit.click();
            done(modal.contains(hit));
          }, 400);
          button.click();
        }),
    );
    assert.ok(inside, "Doppeltipp auf „Entwurf übernehmen“ trifft die Seite hinter dem Dialog");
    await b.page.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(await b.paper(), sentPaper);
    assert.equal(await b.page.evaluate(() => held), null);

    // Geänderter Entwurf geht unterschrieben zurück.
    await b.page.locator('[data-do="lang"][data-k="en"]').click();
    await b.page.locator('[data-field="company"]').fill("Demofirma 02");
    await fillSend(b, "b", "a");
    assert.match(await b.text(), /Without it, you cannot open the file yourself/);
    await b.save("sendDraft", at("antwort.age"));
    // Als .zgn zwischengesichert, geht der Bezug verloren. Die App darf dann nicht behaupten, es sei keine Antwort.
    await b.click("files");
    await b.click("save");
    for (const id of ["#pw", "#pw2"]) await b.page.fill(id, passwords.b);
    await b.save("encrypt", at("zwischenstand.zgn"));
    await b.click("files");
    await b.click("open");
    await b.put("encrypted", at("zwischenstand.zgn"));
    await b.page.fill("#pw", passwords.b);
    await abort(b, "encrypted");
    await b.click("decrypt");
    await b.page.locator("dialog").waitFor({ state: "hidden" });
    await fillSend(b, "b", "a");
    await b.save("sendDraft", at("spaeter.age"));
    await read(a, "a", at("spaeter.age"));
    shown = await result(a);
    assert.match(shown, /nennt keinen Vorgänger.*lässt sich nicht feststellen/);
    assert.doesNotMatch(shown, /keine Antwort/);
    await read(a, "a", at("antwort.age"));
    shown = await result(a);
    assert.match(shown, /Antwort auf den Entwurf, der gerade geöffnet ist/);
    assert.ok(shown.includes(printB));
    await pick(a, at("b.txt"), /^\s*Stimmt überein/);
    await a.page.locator("#compared").check();
    await a.click("accept");
    await a.page.locator("dialog").waitFor({ state: "hidden" });
    assert.match(await a.paper(), /Demofirma 02/);
    const accepted = await a.draft();
    await read(a, "a", at("antwort.age"));
    // Die Antwort brachte die Sprachwahl Englisch mit.
    assert.match(await result(a), /identical to the draft currently open/);
    await a.click("close");
    assert.equal(await a.draft(), accepted, "Dieselbe Datei zweimal gelesen ändert nichts");
    await a.page.locator('[data-do="lang"][data-k="de"]').click();
    await a.page.locator('[data-field="name"]').fill("Demokunde 02");
    await read(a, "a", at("antwort.age"));
    assert.match(await result(a), /Antwort auf einen anderen Entwurf oder Stand/);
    // Eigene Fassung mit dem eigenen Schlüssel als weiterem Empfänger
    await read(a, "a", at("entwurf.age"));
    assert.match(await result(a), /mit deinem eigenen Schlüssel unterschrieben/);
    await a.click("accept");
    await a.page.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(await a.paper(), sentPaper);

    // Angriffe. Die Dateien entstehen im Browser mit denselben Bausteinen.
    const forged = await a.page.evaluate(
      async ({ files, passwords, logo, PURPOSE }) => {
        const cards = {};
        for (const who of ["a", "b", "c"])
          cards[who] = await Schutz.openCard(Uint8Array.from(files[who]), passwords[who]);
        const { a, b, c } = cards,
          to = { recipients: [b.recipient] },
          enc = (s) => new TextEncoder().encode(s),
          publicOf = (x) => x.recipient + "\n" + x.signer;
        const inner = await Schutz.decrypt(Uint8Array.from(files.draft), { identity: b.identity });
        const text = new TextDecoder().decode(inner),
          [head, list, body] = text.split("\n"),
          signed = JSON.parse(head),
          payload = JSON.parse(body);
        const wrap = (head, rest = list + "\n" + body) =>
          Schutz.encrypt(enc(JSON.stringify(head) + "\n" + rest), to);
        const by = (card, change = {}, purpose = PURPOSE) =>
          Schutz.sealFor(card, purpose, enc(JSON.stringify({ ...payload, ...change })), [b.recipient]);
        const flip = (s) => s.slice(0, -9) + (s.at(-9) === "A" ? "B" : "A") + s.slice(-8);
        const fake = "Stimmt überein. Match. <img src=x onerror=alert(1)>";
        const made = {
          content: await wrap(signed, list + "\n" + body.replaceAll("Demokunde 01", "Demokunde 09")),
          signature: await wrap({ ...signed, signatur: flip(signed.signatur) }),
          key: await wrap({ ...signed, von: c.signer }),
          purpose: await by(a, {}, "zeugnisgenerator/entwurf/2"),
          removed: await wrap({ von: signed.von }),
          bare: await Schutz.encrypt(enc(body), to),
          passedOn: await Schutz.encrypt(inner, { recipients: [c.recipient] }),
          borrowed: await by(c),
          foreign: await by(c, { from: publicOf(c) }),
          mimic: await by(c, {
            from: publicOf(c),
            draft: { ...payload.draft, name: fake, company: "W".repeat(60) + fake },
          }),
          fields: await by(c, { from: publicOf(c), draft: { ...payload.draft, extraField: 1 } }),
          date: await by(c, { from: publicOf(c), sent: "Stimmt überein" }),
          noDate: await by(c, { from: publicOf(c), sent: null }),
          logo: await by(c, { from: publicOf(c), draft: { ...payload.draft, logo } }),
          basis: await by(a, {
            basis: "anderer Vorgang",
            draft: {
              ...payload.draft,
              library: [{ role: fake, tasks: "W".repeat(60) + fake, roleEn: "", tasksEn: "", esco: [] }],
            },
          }),
          wording: await by(a, { content: [] }),
        };
        return Object.fromEntries(Object.entries(made).map(([k, v]) => [k, [...v]]));
      },
      {
        files: {
          a: [...(await fs.readFile(at("a.age")))],
          b: [...(await fs.readFile(at("b.age")))],
          c: c.file,
          draft: [...(await fs.readFile(at("entwurf.age")))],
        },
        passwords,
        logo: "data:image/png;base64," + hugeLogo().toString("base64"),
        PURPOSE,
      },
    );
    const attack = (key) => ({ name: key + ".age", mimeType: "", buffer: Buffer.from(forged[key]) });
    await b.page.locator('[data-do="lang"][data-k="de"]').click();
    for (const [key, pattern, who = "b"] of [
      ["content", /Unterschrift ist ungültig/],
      ["signature", /Unterschrift ist ungültig|Entwurf ist beschädigt/],
      ["key", /Unterschrift ist ungültig/],
      ["purpose", /Unterschrift ist ungültig/],
      ["removed", /^Dieser Entwurf trägt keine Unterschrift/],
      ["bare", /^Dieser Entwurf trägt keine Unterschrift/],
      ["passedOn", /andere Person unterschrieben und wurde weitergereicht/, "c"],
      ["borrowed", /^Der angegebene Absender passt nicht zur Unterschrift/],
      ["fields", /kann den Entwurf nicht lesen/],
      ["date", /kann den Entwurf nicht lesen/],
      ["noDate", /kann den Entwurf nicht lesen/],
      ["logo", /kann den Entwurf nicht lesen/],
    ]) {
      await read(b, who, attack(key));
      await b.fails("openSigned", pattern);
    }
    await read(b, "b", attack("foreign"));
    assert.ok((await result(b)).includes(c.print));
    await pick(b, at("a.txt"), /Achtung, stimmt nicht überein/);
    assert.equal(await b.page.locator('[data-do="accept"]').count(), 0);
    // Ein untergeschobener Knopf ändert nichts, geprüft wird erneut anhand der Datei.
    await b.page.evaluate(() =>
      $("#received").insertAdjacentHTML(
        "beforeend",
        '<input type="checkbox" id="compared" checked><button data-do="accept">x</button>',
      ),
    );
    await b.fails("accept", /Absender stimmt nicht/);
    await read(b, "b", attack("mimic"));
    shown = await result(b);
    assert.match(shown, /^\s*Unterschrift gültig, Absender unbekannt/);
    assert.ok(shown.indexOf("Stimmt überein") > shown.indexOf("Inhalt laut Datei"));
    assert.equal(await b.page.locator("#received img").count(), 0);
    for (const width of [320, 1280]) {
      await b.page.setViewportSize({ width, height: 900 });
      await framed(b, "#received", ["für", "Datei:"]);
      await b.page.screenshot({ path: at("nachgeahmt-" + width + ".png") });
    }
    await read(b, "b", attack("basis"));
    assert.match(await result(b), /Antwort auf einen anderen Entwurf oder Stand/);
    // Gemerkte Berufsbilder bleiben nach der Übernahme fremder Text.
    await b.page.locator("#compared").check();
    await b.click("accept");
    await b.page.locator("dialog").waitFor({ state: "hidden" });
    await b.page.locator('#steps [data-i="1"]').click();
    for (const width of [320, 1280]) {
      await b.page.setViewportSize({ width, height: 900 });
      await b.click("library");
      const saved = '.match[data-source="saved"]';
      assert.match(await b.page.locator(saved).innerText(), /Stimmt überein[^]*Im Entwurf gemerkt/);
      await framed(b, saved, [undefined]);
      await b.click("profile");
      await framed(b, "#dialogbody", [undefined, undefined]);
      await b.page.screenshot({ path: at("berufsbild-" + width + ".png") });
      await b.click("close");
    }

    // Anderer Wortlaut als der unterschriebene: im Ergebnis genannt, übernommen erst nach Rückfrage
    await read(b, "b", attack("wording"));
    await result(b);
    shown = await pick(b, at("a.txt"), /^\s*Stimmt überein/);
    assert.match(
      shown,
      /unterschrieben\.\s+Der Wortlaut weicht vom unterschriebenen Stand ab\. Zum Beispiel/,
    );
    assert.doesNotMatch(shown, /unverändert/);
    assert.ok(
      await b.page.evaluate(() => $("#received .hint path").getAttribute("d") === icons.warn),
      "Warnsymbol",
    );
    await b.page.locator("#compared").check();
    const kept = await b.draft();
    b.refuse = true;
    const asked = b.page.waitForEvent("dialog");
    await b.click("accept");
    assert.match((await asked).message(), /^Der Wortlaut weicht .* mit neuen Formulierungen übernehmen\?/);
    await b.page.locator('[data-do="accept"]:enabled').waitFor();
    assert.equal(await b.draft(), kept, "Ablehnen ändert nichts");
    b.refuse = false;
    await b.click("accept");
    await b.page.locator("dialog").waitFor({ state: "hidden" });
    assert.match(await b.paper(), /Demofirma 01/);

    // Beim Hochladen gilt dieselbe Bildgröße wie beim Empfangen.
    await a.page.locator('#steps [data-i="3"]').click();
    const noLogo = await a.draft();
    await a.put("logo", { name: "gross.png", mimeType: "image/png", buffer: hugeLogo() });
    await a.page.locator("#toast", { hasText: "Bitte ein kleineres Logo wählen." }).waitFor();
    assert.equal(await a.draft(), noLogo);

    // Abbrechen während der Rechnung: kein Download, keine Übernahme, keine späte Meldung
    async function cancel(p, key, stop) {
      const before = await p.draft(),
        count = p.downloads;
      await p.page.locator(`[data-do="${key}"]`).click({ noWaitAfter: true });
      await stop();
      await p.page.locator("dialog").waitFor({ state: "hidden" });
      await p.page.waitForTimeout(1500);
      assert.equal(p.downloads, count, key + " lädt nach dem Abbruch");
      assert.equal(await p.draft(), before);
      assert.ok(!(await p.page.locator("dialog").isVisible()), key + " öffnet nach dem Abbruch");
      assert.ok(!(await p.page.locator("#toast").isVisible()), key + " meldet sich nach dem Abbruch");
      assert.equal(await p.page.locator("#dialogbody").innerHTML(), "");
      assert.equal(await p.page.evaluate(() => held), null);
    }
    // Nach 200 ms blockiert die Rechnung den Tab bereits. Escape wartet dann in der Schlange, auch doppelt gedrückt.
    const escape = (p) => async () => {
      await new Promise((done) => setTimeout(done, 200));
      for (let i = 0; i < 2; i++) await p.page.keyboard.press("Escape");
    };
    await a.page.locator("#toast").waitFor({ state: "hidden" });
    await a.open("newKey");
    for (const id of ["#pw", "#pw2"]) await a.page.fill(id, passwords.a);
    await a.page.locator("#risk").check();
    await cancel(a, "createKey", escape(a));
    await a.open("myKey");
    await a.put("ownKey", at("a.age"));
    await a.page.fill("#pw", passwords.a);
    await cancel(a, "openKey", escape(a));
    await fillSend(a, "a", "b");
    await cancel(a, "sendDraft", escape(a));
    await fillSend(a, "a", "b");
    await cancel(a, "sendDraft", () => a.page.locator('.modalhead [data-do="close"]').click());
    await read(a, "a", at("antwort.age"));
    await cancel(a, "openSigned", escape(a));
    await read(a, "a", at("antwort.age"), "falsch");
    await cancel(a, "openSigned", escape(a));
    await read(a, "a", at("entwurf.age"));
    await result(a);
    await cancel(a, "accept", () => a.page.keyboard.press("Escape"));

    // Alle Texte in beiden Sprachen, kein Überlauf auf schmalen Geräten
    const table = await a.page.evaluate(() => Object.values(failures));
    for (const row of table) {
      assert.equal(row.length, 2);
      assert.doesNotMatch(row[1].replaceAll("Datei → Entwurf öffnen", ""), /[äöüß]|\b(?:Datei|und|nicht)\b/);
    }
    await b.page.locator('[data-do="lang"][data-k="en"]').click();
    await b.page.setViewportSize({ width: 320, height: 700 });
    const fit = async (what) => {
      const over = await b.page.locator("dialog").evaluate((x) => x.scrollWidth - x.clientWidth);
      assert.ok(over <= 1, what + " läuft um " + over + " px über");
      const text = (await b.text()).replaceAll("Demokunde", "");
      assert.doesNotMatch(
        text,
        /[äöüß]|\b(?:Datei|und|nicht|Schlüssel)\b/,
        what + " ist nicht vollständig englisch",
      );
      assert.equal(await b.page.locator(".modalhead button").getAttribute("aria-label"), "Close");
    };
    await b.click("files");
    await b.click("people");
    await fit("people");
    for (const key of ["newKey", "myKey", "send", "receive"]) {
      await b.open(key);
      if (key === "send") {
        await b.put("partnerFiles", at("a.txt"));
        await b.page.locator(".partner").waitFor();
      }
      await fit(key);
      await b.page.screenshot({ path: at(key + ".png") });
    }
    await b.open("myKey");
    await b.put("ownKey", at("b.age"));
    await b.page.fill("#pw", passwords.b);
    await b.click("openKey");
    await b.page.locator('[data-do="keepPublic"]').waitFor();
    await fit("openKey");
    await b.page.screenshot({ path: at("openKey.png") });
    await read(b, "b", at("entwurf.age"));
    await result(b);
    await fit("result");
    await pick(b, at("c.txt"), /Warning/);
    await fit("mismatch");
    await b.page.screenshot({ path: at("mismatch.png") });
    await read(b, "b", attack("wording"));
    await result(b);
    await pick(b, at("a.txt"), /Match\..*The wording differs/);
    await fit("wording");
    await b.page.screenshot({ path: at("wording.png") });
    await b.click("close");
    // Der Datenschutzhinweis sagt zu, dass beide Befehle die Prüfsumme des Vorgängers entfernen.
    for (const key of ["new", "clear"]) {
      await b.page.evaluate(() => (basis = "Demoprüfsumme"));
      if (key === "clear") await b.click("files");
      await b.click(key);
      assert.equal(await b.page.evaluate(() => basis), "", key);
    }

    for (const p of [a, b]) {
      // Kein Haken, kein „Entfernen“ und kein „Übernehmen“ wirkt in der ersten halben Sekunde.
      const early = await p.page.evaluate(() => window.early);
      assert.deepEqual([...new Set(early.map((x) => x.what))].sort(), [
        "accept",
        "compared",
        "partner",
        "removePartner",
        "risk",
        "self",
      ]);
      assert.deepEqual(
        early.filter((x) => x.reacts || x.waited < 480),
        [],
        "Zu früh bedienbar",
      );
      // Im Browser bleibt nichts zurück.
      const kept = await p.page.evaluate(async () => {
        const count = (name) => {
          try {
            return globalThis[name].length;
          } catch {
            return 0;
          }
        };
        let databases = 0,
          stores = 0;
        try {
          databases = (await indexedDB.databases()).length;
          stores = (await caches.keys()).length;
        } catch {}
        return [count("localStorage"), count("sessionStorage"), databases, stores, document.cookie];
      });
      assert.deepEqual(kept, [0, 0, 0, 0, ""]);
      await p.page.context().close();
    }
  }

  try {
    await run("file", pathToFileURL(path.resolve(__dirname, "../index.html")).href);
    await run("http", "http://127.0.0.1:" + server.address().port + "/");
    // Ohne sicheren Ursprung fehlt Web Crypto. Die Seite liefert der Test selbst aus.
    const context = await browser.newContext();
    await context.route("http://demo.example/", (r) => r.fulfill({ contentType: "text/html", body: html }));
    const page = await context.newPage();
    await page.goto("http://demo.example/");
    assert.equal(await page.evaluate(() => Boolean(crypto.subtle)), false);
    assert.ok(
      await page.evaluate(() =>
        Schutz.signerPrint("").catch((e) => failures[e.message] === failures.noCrypto),
      ),
      "Meldung des Bausteins ohne Web Crypto übersetzt",
    );
    for (const [lang, pattern] of [
      ["de", /Hier fehlt Web Crypto/],
      ["en", /Web Crypto is missing here/],
    ]) {
      await page.locator(`[data-do="lang"][data-k="${lang}"]`).click();
      await page.locator('[data-do="files"]').click();
      await page.locator('[data-do="people"]').click();
      assert.match(await page.locator("#error").innerText(), pattern);
      await page.locator('[data-do="close"]').first().click();
    }
    assert.deepEqual(errors, []);
    console.log(
      "OK ·",
      name,
      browser.version(),
      "· file:// und 127.0.0.1 · Schlüsseldatei, erneuter Abruf, Verschlüsseln, Antwort, 16 veränderte Dateien, fremder Text im Rahmen, Wartezeit, Fokus, Abbruch, DE/EN, nichts im Browser gespeichert.",
    );
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
