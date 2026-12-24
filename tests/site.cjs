// Public entry point. Uses a loopback server by default. --live explicitly checks GitHub Pages.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const live = process.argv.includes("--live");
  const target = "https://godmodeai2025.github.io/Zeugnisgenerator/";
  const original = await fs.readFile(path.join(__dirname, "../index.html"));
  const bundle = await fs.readFile(path.join(__dirname, "../src/schutz.js"), "utf8");
  const projects = JSON.parse(await fs.readFile(path.join(__dirname, "../daten/mit.json"), "utf8")).projects;
  const output = await fs.mkdtemp(path.join(process.env.TEST_OUTPUT || os.tmpdir(), "site-"));
  console.log("Testausgaben", output);
  const received = [];
  const server = http.createServer((req, res) => {
    received.push([req.method, req.url, req.headers.referer]);
    if (req.method !== "GET" || !["/Zeugnisgenerator/", "/Zeugnisgenerator/index.html"].includes(req.url))
      return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(original);
  });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    if (!live) await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
    const base = live ? target : "http://127.0.0.1:" + server.address().port + "/Zeugnisgenerator/";
    const context = await browser.newContext({
      locale: "de-DE",
      acceptDownloads: true,
      serviceWorkers: "block",
    });
    const errors = [],
      requests = [],
      rejected = [];
    await context.route(/^https?:/, async (route) => {
      const r = route.request();
      requests.push(r.url());
      if (
        r.method() === "GET" &&
        !r.postData() &&
        [base, base + "index.html"].includes(r.url()) &&
        !r.headers().referer
      )
        return route.continue();
      rejected.push(r.url());
      await route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    page.on("dialog", (d) => d.accept());
    const click = (k) =>
      page
        .locator('[data-do="' + k + '"]')
        .first()
        .click();
    const modal = page.locator("dialog");
    const modalText = () => modal.innerText();
    const purpose = { de: "Privates, nicht kommerzielles Projekt", en: "Private, non-commercial project" };
    const checkNotice = async (lang) => {
      const notice = modal.locator(".notices");
      assert.equal(await notice.getAttribute("lang"), lang);
      assert.equal(await notice.locator(".notice-head strong").textContent(), purpose[lang]);
      assert.ok((await modalText()).includes(lang === "de" ? "kostenlos" : "free of charge"));
    };
    const load = async (url) => {
      const response = await page.goto(url, { timeout: 30000 });
      assert.equal(response.status(), 200);
      assert.ok(original.equals(await response.body()), "Website differs from index.html");
    };
    const fit = async (width, dialog = false) => {
      const over = await page.evaluate((useDialog) => {
        const node = useDialog ? document.querySelector("dialog") : document.documentElement;
        return node.scrollWidth - node.clientWidth;
      }, dialog);
      assert.ok(over <= 1, "Überlauf bei " + width + " px: " + over);
    };
    await load(base);
    assert.deepEqual(requests, [base]);
    assert.equal(await page.locator("#purpose").textContent(), purpose.de);
    assert.match(await page.locator("#reviewNote").textContent(), /Privates Projekt/);
    await click("review");
    assert.ok((await modalText()).includes(purpose.de));
    await click("close");
    assert.ok(await page.locator(".web-intro").isVisible());
    assert.match(await page.locator("#papers").innerText(), /Mira Bergmann/);
    assert.equal(
      await page.locator("#imprint").getAttribute("href"),
      "https://godmodeai2025.github.io/MarkZimmermann/",
    );
    assert.equal(
      await page.locator("#repository").getAttribute("href"),
      "https://github.com/GodModeAI2025/Zeugnisgenerator",
    );
    const viewports = [1366, 1120, 900, 768, 390, 320];
    for (const width of viewports) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await fit(width);
      if ([1366, 390].includes(width))
        await page.screenshot({
          path: path.join(output, "Start-" + width + ".png"),
          fullPage: width === 1366,
        });
      await click("privacy");
      await fit(width, true);
      await checkNotice("de");
      assert.match(await modalText(), /GitHub protokolliert die IP-Adresse/);
      assert.match(await modalText(), /verschlüsselte \.zgn-Datei/);
      await page.locator("dialog summary").click();
      assert.match(await modalText(), /widersprechen/);
      if (width === 1366) await page.screenshot({ path: path.join(output, "Datenschutz.png") });
      await click("noticeLanguage");
      await fit(width, true);
      await checkNotice("en");
      assert.match(await modalText(), /IP address/);
      await page.keyboard.press("Escape");
      await click("credits");
      await fit(width, true);
      await checkNotice("de");
      assert.match(await modalText(), /This publication uses the ESCO classification/);
      await click("noticeLanguage");
      await fit(width, true);
      await checkNotice("en");
      assert.match(await modalText(), /copyright and permission notices/);
      assert.equal(await page.locator(".notices pre").count(), projects.length + 1);
      assert.equal(
        await page.locator(".notices pre").last().textContent(),
        bundle.match(/\/\*!([\s\S]*?)\*\//)[1].trim(),
      );
      for (const [i, p] of projects.entries()) {
        const entry = page.locator(".notices details").nth(i);
        assert.equal(await entry.locator("pre").textContent(), p.licenseText);
        for (const name of Object.keys(p.files)) {
          const url = "https://github.com/" + p.repo + "/blob/" + p.ref + "/" + name;
          assert.equal(await entry.locator('a[href="' + url + '"]').count(), 1);
        }
      }
      const anchors = await page
        .locator('a[target="_blank"]')
        .evaluateAll((links) => links.map((a) => [a.protocol, a.rel, a.referrerPolicy]));
      assert.ok(anchors.length > 20);
      for (const row of anchors) assert.deepEqual(row, ["https:", "noopener noreferrer", "no-referrer"]);
      await click("close");
    }
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.locator('[data-do="lang"][data-k="en"]').click();
    assert.equal(await page.locator("#purpose").textContent(), purpose.en);
    assert.match(await page.locator("#reviewNote").textContent(), /Private project/);
    await click("about");
    assert.equal(await page.locator("#modalHeading").textContent(), "Privacy");
    await click("close");
    const marker = "Fiktiver Testeintrag 47";
    const field = page.locator('[data-field="name"]');
    assert.equal(await field.getAttribute("autocomplete"), "off");
    await field.fill(marker);
    assert.ok((await page.locator("#papers").innerText()).includes(marker));
    await click("export");
    assert.ok((await modalText()).includes(purpose.en));
    const doc = page.waitForEvent("download");
    await click("word");
    assert.equal((await doc).suggestedFilename(), "Zeugnis.docx");
    await click("files");
    await click("save");
    for (const id of ["#pw", "#pw2"]) await page.fill(id, "Fiktives Testpasswort 274");
    const draft = page.waitForEvent("download");
    await click("encrypt");
    assert.equal((await draft).suggestedFilename(), "Entwurf.zgn");
    await page.pdf({ path: path.join(output, "Print.pdf"), preferCSSPageSize: true });
    assert.deepEqual(
      await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]),
      [0, 0, ""],
    );
    assert.deepEqual(requests, [base]);
    if (!live) assert.deepEqual(received, [["GET", "/Zeugnisgenerator/", undefined]]);
    const file = path.join(output, "Zeugnisgenerator.html");
    const download = page.waitForEvent("download");
    await page.locator("a.offline").click();
    const result = await download;
    assert.equal(result.suggestedFilename(), "Zeugnisgenerator.html");
    await result.saveAs(file);
    const offline = await fs.readFile(file);
    assert.ok(original.equals(offline), "Download must be identical to original");
    assert.ok(!offline.includes(marker));
    // Chromium can handle download links outside Playwright's page routing.
    if (!live)
      assert.deepEqual(received, [
        ["GET", "/Zeugnisgenerator/", undefined],
        ["GET", "/Zeugnisgenerator/index.html", undefined],
      ]);
    assert.deepEqual(requests, requests.length === 1 ? [base] : [base, base + "index.html"]);
    const atDownload = requests.slice();
    await click("files");
    await click("clear");
    assert.equal(await field.inputValue(), "");
    await context.setOffline(true);
    await page.goto(pathToFileURL(file).href + "#datenschutz");
    assert.equal(await page.locator("#modalHeading").textContent(), "Datenschutz");
    await click("close");
    await page.goto(pathToFileURL(file).href);
    assert.equal(await page.locator("#mode").textContent(), "Offline");
    assert.equal(await page.locator("#purpose").textContent(), purpose.de);
    assert.ok(!(await page.locator(".web-intro").isVisible()));
    assert.match(await page.locator("#papers").innerText(), /Mira Bergmann/);
    for (const [hash, title] of [
      ["datenschutz", "Datenschutz"],
      ["lizenzen", "Quellen und Lizenzen"],
      ["privacy", "Privacy"],
      ["licences", "Sources and licences"],
    ]) {
      await page.goto(pathToFileURL(file).href + "#" + hash);
      await modal.waitFor({ state: "visible" });
      assert.equal(await page.locator("#modalHeading").textContent(), title);
      await checkNotice(["datenschutz", "lizenzen"].includes(hash) ? "de" : "en");
      await click("close");
    }
    assert.deepEqual(requests, atDownload);
    assert.deepEqual(rejected, []);
    assert.deepEqual(errors, []);
    console.log(
      "OK ·",
      live ? "GitHub Pages" : "Loopback",
      "· Start und Download bytegleich · 6 Breiten · 4 Direktlinks · DE/EN · 6 MIT-Texte und Lizenzen der Verschlüsselung · nur Aufruf und gewählter Download.",
    );
  } finally {
    await browser.close();
    if (server.listening) server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
