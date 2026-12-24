"use strict";

// Freiwilliger Austausch mit bestimmten Personen. Verschlüsselung und Unterschrift rechnet schutz.js.
const PURPOSE = "zeugnisgenerator/entwurf/1";
// Prüfsumme des übernommenen Entwurfs, auf dem die Bearbeitung beruht. replace setzt sie.
let basis = "";
// Schlüssel und Dateien des offenen Dialogs, nur im Arbeitsspeicher. closeModal verwirft sie.
let held = null;

// Meldungen des Bausteins und der App in beiden Sprachen. Unbekanntes bekommt einen eigenen Satz.
const failures = {
  unknown: [
    "Das hat nicht geklappt. Prüfe die gewählten Dateien. Es wurde nichts geändert.",
    "That did not work. Check the selected files. Nothing was changed.",
  ],
  noCrypto: [
    "Hier fehlt Web Crypto. Öffne die Seite über https oder die heruntergeladene Offline-Datei.",
    "Web Crypto is missing here. Open the site over https or use the downloaded offline file.",
  ],
  short: [
    "Mindestens zwölf Zeichen für das Passwort verwenden.",
    "Use a password of at least twelve characters.",
  ],
  unequal: ["Die Passwörter stimmen nicht überein.", "The passwords do not match."],
  risk: [
    "Bestätige zuerst, dass es ohne Schlüsseldatei und Passwort keinen Weg zurück gibt.",
    "First confirm that there is no way back without the key file and its password.",
  ],
  noPartner: [
    "Lade mindestens eine öffentliche Datei eines Empfängers.",
    "Load the public file of at least one recipient.",
  ],
  notCompared: [
    "Vergleiche zuerst den Fingerabdruck und setze den Haken.",
    "Compare the fingerprint first and tick the box.",
  ],
  noKey: ["Wähle deine geheime Schlüsseldatei.", "Select your secret key file."],
  badKey: ["Die geheime Schlüsseldatei ist beschädigt.", "The secret key file is damaged."],
  noDraft: [
    "Wähle einen verschlüsselten Entwurf mit der Endung .age bis 4,5 MB.",
    "Select an encrypted draft ending in .age of up to 4.5 MB.",
  ],
  unsigned: [
    "Diese Datei ist nicht für Empfänger verschlüsselt und trägt keine Unterschrift. Entwürfe mit der Endung .zgn öffnest du unter „Datei → Entwurf öffnen“.",
    "This file is not encrypted for recipients and carries no signature. Open drafts ending in .zgn under “Datei → Entwurf öffnen”.",
  ],
  isKey: ["Das ist eine Schlüsseldatei und kein Entwurf.", "This is a key file, not a draft."],
  format: [
    "Die Unterschrift ist gültig, aber diese App-Fassung kann den Entwurf nicht lesen. Nichts wurde übernommen.",
    "The signature is valid, but this version of the app cannot read the draft. Nothing was loaded.",
  ],
  posed: [
    "Der angegebene Absender passt nicht zur Unterschrift. Jemand gibt sich womöglich als diese Person aus. Nichts wurde übernommen.",
    "The stated sender does not match the signature. Someone may be posing as this person. Nothing was loaded.",
  ],
  mismatch: [
    "Der Absender stimmt nicht mit der geladenen Datei überein. Nichts wurde übernommen.",
    "The sender does not match the loaded file. Nothing was loaded.",
  ],
  "Entwurf zu groß. Bitte Logo oder Texte verkleinern.": [
    "Entwurf zu groß. Bitte Logo oder Texte verkleinern.",
    "The draft is too large. Reduce the logo or the text.",
  ],
  "Das Kennwort stimmt nicht.": [
    "Das Passwort der Schlüsseldatei stimmt nicht.",
    "The password for the key file is wrong.",
  ],
  "Das ist keine geheime Schlüsseldatei dieser App.": [
    "Das ist keine geheime Schlüsseldatei.",
    "This is not a secret key file.",
  ],
  "Diese Schlüsseldatei enthält keinen Schlüssel zum Unterschreiben.": [
    "Diese Schlüsseldatei enthält keinen Schlüssel zum Unterschreiben.",
    "This key file contains no signing key.",
  ],
  "Diese Datei wurde für einen anderen Schlüssel verschlüsselt.": [
    "Dieser Entwurf wurde nicht für deinen Schlüssel verschlüsselt.",
    "This draft was not encrypted for your key.",
  ],
  "Die Datei ist beschädigt und lässt sich nicht öffnen.": [
    "Der Entwurf ist beschädigt. Nichts wurde übernommen.",
    "The draft is damaged. Nothing was loaded.",
  ],
  "Diese Datei trägt keine Unterschrift.": [
    "Dieser Entwurf trägt keine Unterschrift. Nichts wurde übernommen.",
    "This draft carries no signature. Nothing was loaded.",
  ],
  "Die Unterschrift stimmt nicht. Der Inhalt wurde nicht übernommen.": [
    "Die Unterschrift ist ungültig. Inhalt, Schlüssel oder Verwendungszweck wurden verändert. Nichts wurde übernommen.",
    "The signature is invalid. The content, key or purpose was changed. Nothing was loaded.",
  ],
  "Diese Datei war für eine andere Person bestimmt.": [
    "Dieser Entwurf war für eine andere Person unterschrieben und wurde weitergereicht. Nichts wurde übernommen.",
    "This draft was signed for someone else and passed on. Nothing was loaded.",
  ],
  "Die Datei enthält mehrere öffentliche Schlüssel. Nimm je Person eine eigene Datei.": [
    "Die Datei enthält mehrere öffentliche Schlüssel. Nimm je Person eine eigene Datei.",
    "The file contains several public keys. Use a separate file for each person.",
  ],
  notPublic: ["Das ist keine öffentliche Schlüsseldatei.", "This is not a public key file."],
  "Der öffentliche Schlüssel ist unvollständig. Er braucht beide Zeilen.": [
    "Die öffentliche Datei ist unvollständig. Sie braucht beide Schlüsselzeilen.",
    "The public file is incomplete. It needs both key lines.",
  ],
};
failures["Das ist kein öffentlicher Schlüssel. Er beginnt mit „age1pq1“."] = failures.notPublic;
failures["Schlüssel brauchen eine sichere Adresse. Öffne die Seite über https, localhost oder als Datei."] =
  failures.noCrypto;
for (const text of [
  "Der öffentliche Schlüssel ist unvollständig oder beschädigt.",
  "Signatur oder Schlüssel ist beschädigt.",
])
  failures[text] = ["Die öffentliche Datei ist beschädigt.", "The public file is damaged."];

// Schließen bricht ab. Dann erscheint auch keine Meldung mehr.
async function attempt(el, work) {
  if ($("#error")) $("#error").hidden = true;
  try {
    await work();
  } catch (e) {
    if (!el.isConnected && !held) return;
    if ($("#progress")) $("#progress").textContent = "";
    showError(Error(tr(...(failures[e.message] || failures.unknown))));
    if (e.file) $("#error").insertAdjacentHTML("beforeend", " " + fileName(e.file));
    $("#error")?.scrollIntoView({ block: "nearest" });
  }
}
// Die Rechnung blockiert den Tab. Davor zeichnet er den Hinweis, danach verarbeitet er Escape und Klicks.
const pause = (ms = 80) => new Promise((done) => setTimeout(done, ms));
async function progress(text) {
  $("#progress").textContent = text;
  $("#progress").scrollIntoView({ block: "nearest" });
  await pause();
}
const stamp = () => {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19)
    .replace("T", "-")
    .replaceAll(":", "");
};
const checksum = async (d) =>
  to64(new Uint8Array(await crypto.subtle.digest("SHA-256", utf(JSON.stringify(d)))));
const fingerprint = (print) => `<code class="fingerprint">${esc(print)}</code>`;
const ownPrint = (print) =>
  `<p>${tr("Dein Fingerabdruck", "Your fingerprint")}${fingerprint(print)}</p>
  <p>${tr(
    "Nenne ihn den anderen auf einem zweiten Weg, zum Beispiel am Telefon.",
    "Tell it to the others through a second channel, for example by phone.",
  )}</p>`;
const fileName = (name) => `${tr("Datei", "File")}: <bdi>${esc(name)}</bdi>`;
const sameCard = (a, b) => a.recipient === b.recipient && a.signer === b.signer;
const downloaded = () =>
  tr(
    "Download gestartet. Datei vor dem Schließen prüfen.",
    "Download started. Check the file before closing.",
  );
const noQES = () =>
  tr(
    "Die Unterschrift ist keine qualifizierte elektronische Signatur. Sie belegt nur den Schlüssel, nicht die Person.",
    "The signature is not a qualified electronic signature. It proves only the key, not the person.",
  );
const rewording = () =>
  tr(
    "Der Wortlaut weicht vom unterschriebenen Stand ab. Zum Beispiel kann sich der Katalog geändert haben.",
    "The wording differs from the signed version. For example, the catalogue may have changed.",
  );
const keyLost = () =>
  tr(
    "Schlüssel weg heißt Entwurf weg. Fehlt die Schlüsseldatei oder ihr Passwort, öffnet niemand mehr die dafür verschlüsselten Entwürfe.",
    "Lose the key and you lose the draft. Without the key file and its password, nobody can open drafts encrypted for it.",
  );

// Der zweite Tipp eines Doppeltipps soll nichts ankreuzen, entfernen oder übernehmen, was noch niemand gelesen hat.
function hold() {
  const all = modal.querySelectorAll('[type="checkbox"], [data-do="removePartner"], [data-do="accept"]');
  for (const x of all) x.disabled = true;
  setTimeout(() => all.forEach((x) => (x.disabled = false)), 500);
}
// Das fieldset sperrt während der Rechnung alles außer „Schließen“, siehe Klickbehandlung in app.js.
function exchangeDialog(title, html) {
  if (!globalThis.crypto?.subtle) throw Error("noCrypto");
  const language = tr("de", "en");
  show(
    title,
    `<fieldset class="exchange" lang="${language}">${html}<p id="progress" role="status" class="small"></p></fieldset>`,
  );
  $("#modalHeading").lang = language;
  $(".modalhead button").setAttribute("aria-label", tr("Schließen", "Close"));
  $(".modalhead button").focus({ preventScroll: true });
  hold();
}
const ownKeyFields = () =>
  `<label>${tr("Deine geheime Schlüsseldatei", "Your secret key file")}<input type="file" id="ownKey" accept=".age"></label>
  <label>${tr("Passwort der Schlüsseldatei", "Password for the key file")}<input id="pw" type="password" autocomplete="off"></label>`;
async function ownCard() {
  const file = $("#ownKey").files[0],
    password = $("#pw").value;
  if (!file) throw Error("noKey");
  if (file.size > 10000) throw Error("Das ist keine geheime Schlüsseldatei dieser App.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  await progress(
    tr(
      "Schlüsseldatei wird geöffnet. Das dauert einige Sekunden.",
      "Opening the key file. This takes a few seconds.",
    ),
  );
  try {
    return await Schutz.openCard(bytes, password);
  } catch (e) {
    throw /beschädigt/.test(e.message) ? Error("badKey") : e;
  }
}
async function readPublicFile(file) {
  try {
    if (file.size > 100000) throw Error("notPublic");
    return await Schutz.readCard(await file.text());
  } catch (e) {
    throw Object.assign(Error(e.message), { file: file.name });
  }
}
async function addPartners(t) {
  const cards = [];
  for (const file of t.files) cards.push({ name: file.name, ...(await readPublicFile(file)) });
  if (!t.isConnected) return;
  t.value = "";
  for (const { name, recipient, print } of cards) {
    if (document.querySelector(`[data-partner="${recipient}"]`)) continue;
    $("#partners").insertAdjacentHTML(
      "beforeend",
      `<div class="partner" data-partner="${esc(recipient)}">
      <div class="row"><strong>${tr("Fingerabdruck", "Fingerprint")}</strong>
      <button class="link danger" data-do="removePartner">${icon("trash")}${tr("Entfernen", "Remove")}</button></div>
      ${fingerprint(print)}<span class="small">${fileName(name)}</span>
      <label class="choice"><input type="checkbox">${tr("Mit der Person verglichen, zum Beispiel am Telefon", "Compared with this person, for example by phone")}</label></div>`,
    );
  }
  hold();
}

// Prüft bei jedem Aufruf neu anhand der aufbewahrten Bytes. Ein Ergebnis wird nirgends abgelegt.
async function readReceived(state) {
  const { data, signer } = await Schutz.openFrom(state.card, PURPOSE, state.bytes);
  try {
    const box = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data)),
      from = await Schutz.readCard(box.from),
      sent = new Date(box.sent);
    if (from.signer !== signer) throw Error("posed");
    // Nur das Format aus sendDraft. new Date(null) wäre sonst der 1.1.1970.
    if (sent.toISOString() !== box.sent || typeof box.basis !== "string") throw Error();
    let reworded = false;
    const d = restoreDraft(box, () => (reworded = true));
    if (d.logo) await loadImage(d.logo);
    const sender = state.expected
      ? sameCard(from, state.expected)
        ? "match"
        : "other"
      : sameCard(from, state.card)
        ? "own"
        : "unknown";
    return { draft: d, from, sent, basis: box.basis, reworded, sender, mark: await checksum(d) };
  } catch (e) {
    throw e.message === "posed" ? e : Error("format");
  }
}
async function showReceived() {
  const box = $("#received"),
    state = held,
    expected = state.expected;
  const got = await readReceived(state),
    current = await checksum(draft);
  if (held !== state || state.expected !== expected) return;
  const intact = got.reworded ? "." : tr(" und unverändert.", " and has not been changed.");
  const verdict = {
    match:
      tr(
        "Stimmt überein. Der Entwurf ist mit dem Schlüssel aus der geladenen Datei unterschrieben",
        "Match. The draft was signed with the key in the loaded file",
      ) + intact,
    other: tr(
      "Achtung, stimmt nicht überein. Der Entwurf ist mit einem anderen Schlüssel unterschrieben als dem aus der geladenen Datei. Er kann von einer fremden Person stammen und lässt sich so nicht übernehmen. Frag auf einem zweiten Weg nach.",
      "Warning, no match. The draft was signed with a different key than the one in the loaded file. It may come from a stranger and cannot be loaded this way. Check with the person through another channel.",
    ),
    own:
      tr(
        "Unterschrift gültig. Der Entwurf ist mit deinem eigenen Schlüssel unterschrieben",
        "Valid signature. The draft was signed with your own key",
      ) + intact,
    unknown: tr(
      "Unterschrift gültig, Absender unbekannt. Vergleiche den Fingerabdruck mit der Person oder lade oben ihre öffentliche Datei.",
      "Valid signature, unknown sender. Compare the fingerprint with the person or load their public file above.",
    ),
  }[got.sender];
  const relation =
    got.mark === current
      ? tr(
          "Die Eingaben gleichen dem gerade geöffneten Entwurf.",
          "The entries are identical to the draft currently open.",
        )
      : !got.basis
        ? tr(
            "Diese Fassung nennt keinen Vorgänger. Ob sie eine Antwort auf deinen Entwurf ist, lässt sich nicht feststellen.",
            "This version names no predecessor. Whether it is a reply to your draft cannot be determined.",
          )
        : got.basis === current
          ? tr("Antwort auf den Entwurf, der gerade geöffnet ist.", "Reply to the draft currently open.")
          : tr(
              "Antwort auf einen anderen Entwurf oder Stand als den, der gerade geöffnet ist.",
              "Reply to a different draft or version than the one currently open.",
            );
  const warn = got.sender === "other",
    cut = (s) => `<bdi>${tr("„", "“")}${esc(s.slice(0, 120))}${tr("“", "”")}</bdi>`;
  box.innerHTML = `<div class="hint ${warn ? "error" : ""}" role="alert">${icon(got.sender === "unknown" || warn || got.reworded ? "warn" : "check")}<strong>${verdict}${got.reworded ? "<br>" + rewording() : ""}</strong></div>
    <p>${tr("Fingerabdruck des Absenders", "Sender’s fingerprint")}${fingerprint(got.from.print)}</p>
    ${warn ? `<p>${tr("Fingerabdruck der geladenen Datei", "Fingerprint of the loaded file")}${fingerprint(expected.print)}</p>` : ""}
    <ul><li>${relation}</li>
    <li>${tr("Unterschrieben laut Absender am", "Signed, according to the sender, on")} ${got.sent.toLocaleString(tr("de-DE", "en-GB"))}</li>
    <li>${tr("Inhalt laut Datei: Zeugnis für", "Content according to the file: reference for")} ${cut(got.draft.name)}</li>
    <li>${tr("Unternehmen laut Datei:", "Company according to the file:")} ${cut(got.draft.company)}</li></ul>
    <p class="small">${noQES()}</p>
    ${got.sender === "match" || got.sender === "unknown" ? `<label class="choice"><input type="checkbox" id="compared">${tr("Diesen Fingerabdruck habe ich mit der Person verglichen, zum Beispiel am Telefon", "I compared this fingerprint with the person, for example by phone")}</label>` : ""}
    ${warn ? "" : `<div class="actions"><button class="primary" data-do="accept">${tr("Entwurf übernehmen", "Load draft")}</button></div>`}`;
  hold();
}
async function setExpected(t) {
  const file = t.files[0],
    state = held;
  // Inhalt, Herkunft und Übernehmen verschwinden gemeinsam, bis die neue Prüfung fertig ist.
  state.expected = null;
  $("#received").replaceChildren();
  const card = file && (await readPublicFile(file));
  if (held !== state || t.files[0] !== file) return;
  state.expected = card;
  await showReceived();
}

const exchange = {
  people() {
    exchangeDialog(
      tr("Mit bestimmten Personen austauschen", "Exchange with specific people"),
      `<p>${tr(
        "Freiwillig. Den Entwurf öffnen nur die Personen, deren öffentliche Datei du auswählst. Er ist post-quantensicher verschlüsselt und trägt deine Unterschrift. Zurück geht er auf demselben Weg.",
        "Optional. Only the people whose public files you select can open the draft. It uses post-quantum encryption and carries your signature. Replies come back the same way.",
      )}</p>` +
        option(
          "newKey",
          "lock",
          tr("Schlüsseldatei anlegen", "Create a key file"),
          tr("Einmalig, mit eigenem Passwort", "Once, with its own password"),
        ) +
        option(
          "myKey",
          "user",
          tr("Fingerabdruck und öffentliche Datei abrufen", "Show your fingerprint and public file"),
          tr("Aus deiner geheimen Schlüsseldatei", "From your secret key file"),
        ) +
        option(
          "send",
          "load",
          tr("Entwurf verschlüsseln und unterschreiben", "Encrypt and sign the draft"),
          tr("Für andere Personen oder als Antwort", "For other people or as a reply"),
        ) +
        option(
          "receive",
          "folder",
          tr("Unterschriebenen Entwurf öffnen", "Open a signed draft"),
          tr("Lokale Datei mit der Endung .age", "Local file ending in .age"),
        ) +
        `<p class="small">${noQES()}</p>
        <p class="small">${tr(
          "Entwürfe mit Passwort und der Endung .zgn funktionieren weiter wie bisher. Sie tragen keine Unterschrift.",
          "Password-protected drafts ending in .zgn work as before. They carry no signature.",
        )}</p>`,
    );
  },
  newKey() {
    exchangeDialog(
      tr("Schlüsseldatei anlegen", "Create a key file"),
      `<div class="hint">${icon("warn")}<strong>${keyLost()}</strong></div>
      <p>${tr(
        "Es entstehen zwei Dateien. Die geheime behältst du, die öffentliche gibst du weiter. Der Browser speichert keine davon.",
        "This creates two files. Keep the secret one and pass on the public one. The browser stores neither.",
      )}</p>
      <label>${tr("Passwort (mindestens 12 Zeichen)", "Password (at least 12 characters)")}<input id="pw" type="password" autocomplete="off"></label>
      <label>${tr("Passwort wiederholen", "Repeat password")}<input id="pw2" type="password" autocomplete="off"></label>
      <label class="choice"><input type="checkbox" id="risk">${tr("Verstanden. Niemand kann Schlüsseldatei oder Passwort wiederherstellen.", "Understood. Nobody can recover the key file or its password.")}</label>
      <div class="actions"><button class="primary" data-do="createKey">${tr("Schlüsseldatei anlegen", "Create key file")}</button></div>`,
    );
  },
  async createKey(btn) {
    const password = $("#pw").value;
    if (password.trim().length < 12) throw Error("short");
    if (password !== $("#pw2").value) throw Error("unequal");
    if (!$("#risk").checked) throw Error("risk");
    await progress(
      tr("Schlüssel werden erzeugt. Das dauert einige Sekunden.", "Creating keys. This takes a few seconds."),
    );
    const made = await Schutz.newCard(password);
    await pause();
    if (!btn.isConnected) return;
    exchangeDialog(
      tr("Schlüsseldateien herunterladen", "Download the key files"),
      ownPrint(made.print) +
        `<p>${tr(
          "Fingerabdruck und öffentliche Datei kannst du später im selben Menü erneut abrufen. Dafür brauchst du die geheime Schlüsseldatei und ihr Passwort.",
          "You can get the fingerprint and the public file again later from the same menu. You need the secret key file and its password.",
        )}</p>` +
        option(
          "keepSecret",
          "lock",
          tr("1. Geheime Schlüsseldatei", "1. Secret key file"),
          tr("Behalten und sichern, nie weitergeben", "Keep it and back it up, never pass it on"),
        ) +
        option(
          "keepPublic",
          "download",
          tr("2. Öffentliche Datei", "2. Public file"),
          tr(
            "Zum Weitergeben. Verfügbar nach dem Download der geheimen Datei",
            "To pass on. Available after downloading the secret file",
          ),
        ),
    );
    held = { ...made, stamp: stamp() };
    $('[data-do="keepPublic"]').disabled = true;
  },
  keepSecret() {
    download(
      new Blob([held.file], { type: "application/octet-stream" }),
      `Schluessel-geheim-${held.stamp}.age`,
    );
    $('[data-do="keepPublic"]').disabled = false;
    $("#progress").textContent = tr(
      "Download gestartet. Prüfe, ob die geheime Datei angekommen ist, bevor du die öffentliche weitergibst.",
      "Download started. Check that the secret file has arrived before you pass on the public one.",
    );
  },
  keepPublic() {
    download(new Blob([held.public], { type: "text/plain" }), `Schluessel-oeffentlich-${held.stamp}.txt`);
    $("#progress").textContent = held.file
      ? tr(
          "Download gestartet. Prüfe vor dem Schließen, ob beide Dateien angekommen sind.",
          "Download started. Check that both files have arrived before closing.",
        )
      : downloaded();
  },
  myKey() {
    exchangeDialog(
      tr("Fingerabdruck und öffentliche Datei abrufen", "Show your fingerprint and public file"),
      `${ownKeyFields()}
      <div class="actions"><button class="primary" data-do="openKey">${tr("Öffnen", "Open")}</button></div>`,
    );
  },
  async openKey(btn) {
    const { recipient, signer, print } = await ownCard();
    await pause();
    if (!btn.isConnected) return;
    exchangeDialog(
      tr("Fingerabdruck und öffentliche Datei", "Fingerprint and public file"),
      ownPrint(print) +
        option(
          "keepPublic",
          "download",
          tr("Öffentliche Datei", "Public file"),
          tr("Zum Weitergeben", "To pass on"),
        ),
    );
    held = { public: recipient + "\n" + signer + "\n", stamp: stamp() };
  },
  send() {
    exchangeDialog(
      tr("Entwurf verschlüsseln und unterschreiben", "Encrypt and sign the draft"),
      `<p>${tr(
        "Die gewählten Personen lesen alle Felder, auch ausgeblendete Sprachfassungen, Bewertungen, eigene Berufsbilder, Logo und Wortlaut.",
        "The selected people can read every field, including hidden language versions, grades, saved profiles, logo and wording.",
      )}</p>
      <label>${tr("Öffentliche Dateien der Empfänger", "Public files of the recipients")}<input type="file" id="partnerFiles" accept=".txt,text/plain" multiple></label>
      <div id="partners"></div>
      ${ownKeyFields()}
      <label class="choice"><input type="checkbox" id="self" checked>${tr("Meinen Schlüssel als weiteren Empfänger dazunehmen. Ohne ihn kannst du die Datei selbst nicht mehr öffnen.", "Add my key as another recipient. Without it, you cannot open the file yourself.")}</label>
      <p class="small">${keyLost()}</p><p class="small">${noQES()}</p>
      <div class="actions"><button class="primary" data-do="sendDraft">${tr("Verschlüsseln und unterschreiben", "Encrypt and sign")}</button></div>`,
    );
  },
  removePartner(btn) {
    btn.closest(".partner").remove();
    hold();
    $("#partnerFiles").focus();
  },
  async sendDraft(btn) {
    const partners = [...document.querySelectorAll("[data-partner]")],
      self = $("#self").checked;
    if (!partners.length) throw Error("noPartner");
    if (partners.some((p) => !p.querySelector("input").checked)) throw Error("notCompared");
    const recipients = new Set(partners.map((p) => p.dataset.partner)),
      card = await ownCard();
    if (self) recipients.add(card.recipient);
    const from = card.recipient + "\n" + card.signer,
      data = draftBytes({ ...draftPayload(draft), from, sent: new Date().toISOString(), basis });
    const box = await Schutz.sealFor(card, PURPOSE, data, [...recipients]);
    await pause();
    if (!btn.isConnected) return;
    download(new Blob([box], { type: "application/octet-stream" }), `Entwurf-${stamp()}.age`);
    closeModal();
    notify(downloaded());
  },
  receive() {
    exchangeDialog(
      tr("Unterschriebenen Entwurf öffnen", "Open a signed draft"),
      `<label>${tr("Verschlüsselter Entwurf", "Encrypted draft")}<input type="file" id="sealed" accept=".age"></label>
      ${ownKeyFields()}
      <div class="actions"><button class="primary" data-do="openSigned">${tr("Öffnen", "Open")}</button></div>`,
    );
  },
  async openSigned(btn) {
    const file = $("#sealed").files[0];
    if (!file || file.size > 4500000) throw Error("noDraft");
    const bytes = new Uint8Array(await file.arrayBuffer()),
      kind = Schutz.lockKind(bytes);
    if (kind !== "key") throw Error(kind ? "isKey" : "unsigned");
    const state = { bytes, card: await ownCard(), expected: null };
    await readReceived(state);
    await pause();
    if (!btn.isConnected) return;
    exchangeDialog(
      tr("Absender prüfen", "Check the sender"),
      `<label>${tr("Öffentliche Datei des erwarteten Absenders zum Vergleich", "Public file of the expected sender for comparison")}<input type="file" id="expected" accept=".txt,text/plain"></label>
      <div id="received"></div>`,
    );
    held = state;
    await showReceived();
  },
  async accept(btn) {
    const compared = $("#compared")?.checked,
      got = await readReceived(held);
    // Der zweite Tipp eines Doppeltipps trifft so noch den gesperrten Dialog, nicht die Rückfrage oder die Seite.
    await pause(500);
    if (!btn.isConnected) return;
    if (got.sender === "other") throw Error("mismatch");
    if (got.sender !== "own" && !compared) throw Error("notCompared");
    if (
      got.reworded &&
      !confirm(
        rewording() +
          tr(
            " Die Eingaben mit neuen Formulierungen übernehmen? Die ursprüngliche Datei bleibt unverändert.",
            " Load the entries with newly generated wording? The original file stays unchanged.",
          ),
      )
    )
      return;
    if (
      dirty &&
      !confirm(
        tr(
          "Aktuellen Entwurf einschließlich eigener Berufsbilder ersetzen? Ungesicherte Änderungen gehen verloren.",
          "Replace the current draft including saved profiles? Unsaved changes will be lost.",
        ),
      )
    )
      return;
    dirty = false;
    replace(got.draft, false, got.mark);
    notify(tr("Entwurf übernommen. Antworten geht auf demselben Weg.", "Draft loaded. Reply the same way."));
  },
};
