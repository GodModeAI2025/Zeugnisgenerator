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
    await page.selectOption("#scope", "saved");
    assert.equal(await page.locator('[data-do="profile"]').count(), 1);
    await page.selectOption("#scope", "curated");
    await page.fill("#roleQ", "Software development");
    await click("profile");
    assert.equal(await page.locator("[data-task]:checked").count(), 0);
    for (const n of [0, 1, 2]) await page.locator('[data-task="' + n + '"]').check();
    await click("applyRole");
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
    const modalText = () => page.locator("dialog").innerText();
    const modalFit = async (label) => {
      const r = await page.locator("dialog").evaluate((node) => node.scrollWidth - node.clientWidth);
      assert.ok(r <= 1, label + " overflow " + r);
    };
    await click("credits");
    assert.equal(await page.locator(".notices details").count(), 7);
    assert.match(await modalText(), /This service uses the ESCO classification/);
    await page.locator(".notices summary").first().click();
    assert.match(await modalText(), /Permission is hereby granted/);
    await page.screenshot({ path: path.join(output, "Lizenzen.png") });
    await click("close");
    await page.locator('[data-do="lang"][data-k="both"]').click();
    await step(2);
    await click("extras");
    await page.fill("#criterionQ", "Belastbarkeit");
    assert.equal(await page.locator("[data-extra]:visible").count(), 1);
    await page.locator('[data-extra="resilience"]').check();
    await page.fill("#criterionQ", "Communication");
    await page.locator('[data-extra="communication"]').check();
    await page.fill("#criterionQ", "");
    assert.equal(await page.locator('[data-extra="delegation"]').isDisabled(), true);
    await page.screenshot({ path: path.join(output, "Kriterien.png") });
    await click("useExtras");
    await click("review");
    assert.match(await modalText(), /Kommunikation/);
    await click("close");
    for (const k of ["communication", "resilience"])
      await page.locator('[data-do="grade"][data-k="' + k + '"][data-i="2"]').click();
    await page.locator('[data-do="wording"][data-k="communication"]').click();
    assert.equal(await page.locator(".word-choice").count(), 2);
    assert.match(await modalText(), /listened carefully/);
    await page.locator('[data-do="chooseWording"][data-i="1"]').click();
    assert.match(await paper(), /hörte aufmerksam zu/);
    assert.match(await paper(), /listened carefully/);
    await step(1);
    const roleBefore = await field("jobs.0.role").inputValue();
    await click("library");
    await page.selectOption("#scope", "esco");
    await page.fill("#roleQ", "data scientist");
    await page.screenshot({ path: path.join(output, "Berufe.png") });
    await click("profile");
    assert.equal(await page.locator("#takeTitle").isChecked(), false);
    assert.equal(await page.locator('[data-do="applyRole"]').isDisabled(), true);
    await page.locator("#takeTitle").check();
    await page.fill("#proposedDE", "Geprüfter Titel");
    await page.fill("#proposedEN", "Checked title");
    await click("returnLibrary");
    assert.equal(await field("jobs.0.role").inputValue(), roleBefore);
    assert.equal(await page.locator("#roleQ").inputValue(), "data scientist");
    await page.fill("#roleQ", "ICT project manager");
    await click("profile");
    assert.equal(await page.locator("[data-task]:checked").count(), 0);
    assert.equal(await page.locator('[data-kind="knowledge"]').count(), 0);
    const firstSkill = page.locator("[data-task]").first();
    const lines = (await firstSkill.locator("..").innerText()).split("\n").filter(Boolean);
    assert.equal(lines.length, 2);
    await firstSkill.check();
    assert.match(await page.locator("#counts").innerText(), /1 Aufgabe$/);
    assert.match(lines[1], /^[A-Z][a-z-]+ing\b/);
    await page.fill("#taskQ", "zzzz-no-match");
    assert.equal(await page.locator("#noTasks").isVisible(), true);
    assert.equal(await page.locator("[data-task]:visible").count(), 0);
    await page.fill("#taskQ", lines[1]);
    assert.ok(await firstSkill.isVisible());
    assert.ok(await firstSkill.isChecked());
    await page.fill("#taskQ", "");
    await page.screenshot({ path: path.join(output, "Auswahl.png") });
    await click("applyRole");
    assert.equal(await field("jobs.0.role").inputValue(), roleBefore);
    assert.ok((await field("jobs.0.tasks").inputValue()).includes(lines[0]));
    assert.ok((await field("jobs.0.tasksEn").inputValue()).includes(lines[1]));
    assert.equal(await page.locator("#papers .credit").count(), 2);
    assert.match(await paper(), /This publication uses the ESCO classification/);
    await click("remember");
    await click("export");
    await download("word", "Katalog.docx");
    await page.pdf({ path: path.join(output, "Katalog.pdf"), preferCSSPageSize: true });
    const snapshot = await paper();
    await click("files");
    await click("save");
    await page.fill("#pw", pw);
    await page.fill("#pw2", pw);
    await download("encrypt", "Katalog.zgn");
    await click("files");
    await click("clear");
    await click("files");
    await click("open");
    await page.locator("#encrypted").setInputFiles(path.join(output, "Katalog.zgn"));
    await page.fill("#pw", pw);
    await click("decrypt");
    await page.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(await paper(), snapshot);
    await field("kind").selectOption("training");
    await step(1);
    await click("library");
    await page.selectOption("#scope", "esco");
    await page.fill("#roleQ", "3D animator");
    await click("profile");
    await page.locator('[data-kind="knowledge"]').first().check();
    const old = await field("jobs.0.tasks").inputValue();
    await click("applyRole");
    assert.equal(await field("jobs.0.tasks").inputValue(), old);
    await step(0);
    assert.ok((await field("skills").inputValue()).length > 0);
    assert.ok((await field("skillsEn").inputValue()).length > 0);
    await page.locator('[data-do="lang"][data-k="en"]').click();
    await step(1);
    await click("library");
    assert.match(await modalText(), /Search jobs/);
    await page.selectOption("#scope", "saved");
    await click("profile");
    assert.match(await modalText(), /ESCO/);
    await click("close");
    await click("files");
    await click("sample");
    await step(1);
    await click("add");
    await page.locator('[data-do="library"][data-i="1"]').click();
    await page.selectOption("#scope", "esco");
    await page.fill("#roleQ", "ICT project manager");
    await click("profile");
    assert.ok(await page.locator("#takeTitle").isChecked());
    await page.fill("#proposedDE", "IT-Projektmanagerin");
    await page.fill("#proposedEN", "");
    await click("applyRole");
    assert.match(await modalText(), /beide Funktionsbezeichnungen/);
    await page.fill("#proposedEN", "IT Project Manager");
    await page.locator("[data-task]").first().check();
    await click("applyRole");
    assert.equal(await field("jobs.1.role").inputValue(), "IT-Projektmanagerin");
    await page.locator('[data-do="lang"][data-k="both"]').click();
    assert.equal(await field("jobs.1.roleEn").inputValue(), "IT Project Manager");
    assert.equal(await page.locator("#papers .credit").count(), 2);
    await click("files");
    await click("sample");
    for (const width of [1366, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await step(1);
      await click("library");
      await page.selectOption("#scope", "esco");
      await page.fill("#roleQ", "3D animator");
      await modalFit("search " + width);
      await click("profile");
      await modalFit("profile " + width);
      if (width === 390) await page.screenshot({ path: path.join(output, "Mobil-Katalog.png") });
      await click("close");
      await step(2);
      await click("extras");
      await modalFit("extras " + width);
      await click("close");
      await click("credits");
      await page.locator("summary").last().click();
      await modalFit("licenses " + width);
      await click("close");
    }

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
      "OK · Offline · MIT, ESCO, DE/EN, Suche, Kriterien, Varianten, Quellenhinweise, CSV, Word, PDF, Logo, Entwürfe, 24 Layouts und Katalogdialoge, keine HTTP-Anfragen.",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
