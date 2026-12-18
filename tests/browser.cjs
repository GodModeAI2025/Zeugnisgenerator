// Optionaler lokaler Browserlauf. Benötigt Playwright mit Chromium.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const output = await fs.mkdtemp(path.join(process.env.TEST_OUTPUT || os.tmpdir(), "zeugnis-"));
  console.log("Testausgaben", output);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({
      locale: "de-DE",
      viewport: { width: 1366, height: 900 },
      offline: true,
      acceptDownloads: true,
    });
    const errors = [],
      requests = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) requests.push(r.url());
    });
    page.on("dialog", (d) => d.accept());
    page.setDefaultTimeout(6000);
    const click = (key) =>
      page
        .locator('[data-do="' + key + '"]')
        .first()
        .click();
    const field = (k) => page.locator('[data-field="' + k + '"]');
    const step = (i) => page.locator('nav [data-i="' + i + '"]').click();
    const paper = () => page.locator("#papers").innerText();
    const download = async (key, filename) => {
      const pending = page.waitForEvent("download");
      await click(key);
      const file = await pending;
      await file.saveAs(path.join(output, filename));
    };
    await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
    assert.match(await paper(), /Mira Bergmann/);
    await page.screenshot({ path: path.join(output, "Desktop.png"), fullPage: true });
    const logo = await page.locator(".brandmark").screenshot();
    await click("export");
    await download("word", "Muster.docx");
    await page.pdf({ path: path.join(output, "Muster.pdf"), preferCSSPageSize: true });
    await step(2);
    const grade = page.locator('button[data-k="total"][data-i="2"]');
    await grade.click();
    await click("export");
    assert.match(await page.locator("dialog").innerText(), /Gesamturteil/);
    assert.equal(await page.locator('[data-do="word"]').count(), 0);
    await click("close");
    await grade.click();
    await page.locator('[data-do="lang"][data-k="both"]').click();
    await step(1);
    await click("remember");
    await click("add");
    await page.locator('[data-do="library"][data-i="1"]').click();
    assert.equal(await page.locator('[data-do="applyRole"]').count(), 11);
    await page.locator('[data-do="applyRole"][data-n="1"]').click();
    await field("jobs.0.to").fill("2024-06-30");
    await field("jobs.1.from").fill("2024-07-01");
    await field("jobs.1.to").fill("2026-11-30");
    await field("jobs.1.tasks").fill(
      "Entwicklung & Tests\nQualität prüfen\nBefragung zur Zufriedenheit der Gäste",
    );
    assert.match(await paper(), /Software development/);
    assert.doesNotMatch(await paper(), /nur teilweise zu unserer/);
    await step(0);
    await field("name").fill("Zoë O’Neil & Jörg");
    await field("gender").selectOption("star");
    await step(3);
    await field("cover").check();
    await field("recipient").fill("Zoë O’Neil & Jörg\nMusterweg 1\n12345 Musterstadt");
    await page.locator("#logo").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: logo });
    await page.locator("#papers img").first().waitFor();
    assert.equal(await page.locator("#papers img").count(), 4);
    assert.match(await page.locator("#review").innerText(), /Keine offenen/);
    const before = await paper();
    assert.match(before, /Kolleg\*innen/);
    assert.match(before, /Your reference/);
    await click("expand");
    assert.equal(await page.locator("dialog .sheet").count(), 4);
    await click("close");
    await click("export");
    await download("word", "Beide.docx");
    await page.pdf({ path: path.join(output, "Beide.pdf"), preferCSSPageSize: true, printBackground: true });
    await click("files");
    await click("save");
    const pw = "testweise Prüfung 012345";
    await page.fill("#pw", pw);
    await page.fill("#pw2", pw);
    await download("encrypt", "Entwurf.zgn");
    assert.doesNotMatch(await fs.readFile(path.join(output, "Entwurf.zgn"), "utf8"), /Zoë|Nordlicht/);
    await click("files");
    await click("clear");
    assert.doesNotMatch(await paper(), /Zoë|Nordlicht/);
    await click("files");
    await click("open");
    await page.locator("#encrypted").setInputFiles(path.join(output, "Entwurf.zgn"));
    await page.fill("#pw", "falsch");
    await click("decrypt");
    await page.locator("#error:visible").waitFor();
    assert.match(await page.locator("#error").innerText(), /Passwort/);
    await page.fill("#pw", pw);
    await click("decrypt");
    await page.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(await paper(), before);
    await click("csv");
    const upload = async (content) =>
      page
        .locator("#csvInput")
        .setInputFiles({ name: "Muster.csv", mimeType: "text/csv", buffer: Buffer.from(content) });
    await upload("Name;Beginn\nFehler;31.02.2026");
    await page.locator("#error:visible").waitFor();
    assert.match(await page.locator("#error").innerText(), /Datum/);
    await upload(
      'Name;Funktion;Aufgaben\nAlex;Lager;"Prüfen; buchen"\nKim;Test;"<img src=x onerror=alert(1)>"',
    );
    await page.locator("#person").selectOption("1");
    await click("takeCSV");
    assert.match(await paper(), /Kim/);
    assert.match(await paper(), /<img src=/);
    assert.equal(await page.locator("#papers img").count(), 0);
    assert.doesNotMatch(await paper(), /Zoë|Nordlicht|Zufriedenheit/);
    await step(2);
    assert.equal(await page.locator('.score [aria-pressed="true"]').count(), 0);
    await click("files");
    await click("sample");
    for (const width of [1440, 1120, 900, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (let i = 0; i < 4; i++) {
        await step(i);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 1, "Horizontales Überlaufen bei " + width + " px in Schritt " + i);
        if (width === 390 && i === 2)
          await page.screenshot({ path: path.join(output, "Mobil.png"), fullPage: true });
      }
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    console.log(
      "OK · CSV, Beurteilung, Bibliothek, Word, PDF, Logo, verschlüsselte Datei, 24 Layouts, keine HTTP-Anfragen.",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
