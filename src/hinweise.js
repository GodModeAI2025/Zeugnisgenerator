"use strict";

// Only fixed links and pinned catalogue metadata belong here. Never use draft data in URLs.
const projectPurpose = (t) => t("Privates, nicht kommerzielles Projekt", "Private, non-commercial project");

function projectInfo() {
  const local = location.protocol === "file:";
  $(".web-intro").hidden = local;
  $("#purpose").textContent = projectPurpose(tr);
  $("#mode").textContent = local ? "Offline" : tr("Eingaben lokal", "Local editing");
  $("#introTitle").textContent = tr(
    "Arbeitszeugnisse auf Deutsch und Englisch",
    "Employment references in German and English",
  );
  $("#introCopy").textContent = tr(
    "Online bitte mit fiktiven Daten testen. Für echte Angaben die Offline-Datei verwenden.",
    "Use fictional data online. For personal information, use the offline file.",
  );
  $("#introInfo").textContent = tr("Datenschutz", "Privacy");
  $("#hostingNote").textContent = tr(
    "GitHub Pages protokolliert beim Aufruf die IP-Adresse. Die Eingaben verarbeitet dein Browser.",
    "GitHub Pages logs your IP address when you visit. Your browser processes your entries.",
  );
  $("#offlineLabel").textContent = tr("Offline-Datei herunterladen", "Download offline file");
  $("#reviewNote").textContent = tr(
    "Privates Projekt · Entwurf vor Verwendung prüfen",
    "Private project · Review the draft before use",
  );
  $('.foot [data-do="about"]').textContent = tr("Datenschutz", "Privacy");
  $('.foot [data-do="credits"]').textContent = tr("Quellen & Lizenzen", "Sources & licences");
  $("#imprint").textContent = tr("Impressum", "Legal notice");
}

function outside(url, label) {
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(label)}</a>`;
}

function openNotice(key, english = draft.lang === "en") {
  const t = (de, en) => (english ? en : de);
  const title =
    key === "privacy" ? t("Datenschutz", "Privacy") : t("Quellen und Lizenzen", "Sources and licences");
  const language = english ? "en" : "de";
  const switcher = `<button class="link" data-do="noticeLanguage" data-k="${key}" data-lang="${english ? "de" : "en"}" lang="${english ? "de" : "en"}">${t("English", "Deutsch")}</button>`;
  const intro = `<div class="notice-head">
    <strong>${projectPurpose(t)}</strong>${switcher}
  </div>`;
  const links = `<p class="small">${t("Externe Links öffnen eine andere Seite in einem neuen Tab.", "External links open another site in a new tab.")}</p>`;
  const footer = `<div class="notice-foot"><button class="link" data-do="close">${t("Schließen", "Close")}</button>
    ${outside($("#imprint").href, t("Impressum und Kontakt", "Legal notice and contact"))}</div>`;
  show(
    title,
    `<div class="notices" lang="${language}">${intro}${key === "privacy" ? privacyText(t) : licenceText(t)}${links}${footer}</div>`,
    true,
  );
  $("#modalHeading").lang = language;
  // Set text directly so the HTML parser cannot normalise original CRLF line endings.
  if (key === "licences") {
    // Der Baustein trägt die Lizenztexte seiner Pakete im ersten Kommentar.
    const texts = [
      ...mit.projects.map((p) => p.licenseText),
      $("#schutz")
        .textContent.match(/\/\*!([\s\S]*?)\*\//)[1]
        .trim(),
    ];
    modal.querySelectorAll(".notices pre").forEach((pre, i) => {
      pre.textContent = texts[i];
    });
  }
  $(".modalhead button").setAttribute("aria-label", t("Schließen", "Close"));
  $(".modalhead button").focus({ preventScroll: true });
}

function privacyText(t) {
  const hosting = outside(
    "https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection",
    "GitHub Pages",
  );
  const privacy = outside(
    "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement",
    t("Datenschutz bei GitHub", "GitHub Privacy Statement"),
  );
  const contact = outside($("#imprint").href, t("Impressum", "legal notice"));
  const gdpr = outside(
    "https://eur-lex.europa.eu/eli/reg/2016/679/oj/" + t("deu", "eng"),
    t("DSGVO", "GDPR"),
  );
  return `<p>${t(
    "Du kannst den Zeugnisgenerator kostenlos und ohne Anmeldung ausprobieren. Dein Browser verarbeitet deine Eingaben im aktuellen Tab. Der Generator sendet weder Zeugnisdaten noch Dateien oder Passwörter an die für das Projekt verantwortliche Person, an GitHub, WorkMCP oder einen KI-Dienst.",
    "You can try the generator free of charge without signing in. Your browser processes your entries in the current tab. The generator sends no reference data, files or passwords to the person running this project, GitHub, WorkMCP or an AI service.",
  )}</p>
  <h3>${t("Online aufrufen oder offline öffnen", "Opening the website or the offline file")}</h3>
  <p>${t(
    "Die Projektseite und der Download kommen von GitHub Pages. Beim Abruf erhält GitHub technische Angaben wie IP-Adresse, Zeitpunkt, angeforderte Adresse und Browserinformationen. GitHub protokolliert die IP-Adresse zur Sicherheit auch ohne Anmeldung.",
    "GitHub Pages serves the project site and download. Requests disclose technical information such as IP address, time, requested URL and browser information to GitHub. GitHub logs the IP address for security even when you are signed out.",
  )} ${hosting} · ${privacy}</p>
  <p>${t(
    "Die heruntergeladene HTML-Datei lässt sich ohne Netz öffnen. Der Generator setzt keine Cookies, bindet keine externen Schriften ein und nutzt keine Webanalyse. Externe Links führen zu den jeweiligen Anbietern.",
    "The downloaded HTML file opens without a network connection. The generator sets no cookies and loads no external fonts or analytics. Following external links connects you to the linked providers.",
  )}</p>
  <h3>${t("Was im Tab und in Dateien steckt", "What the tab and files contain")}</h3>
  <ul>
    <li>${t("Name, Unternehmen, Zeiten, Tätigkeiten, Bewertungen und Briefdaten ergeben den Entwurf. Die App liest eine gewählte CSV-Datei zur Auswahl vollständig im Tab. Nur die unterstützten Felder der gewählten Zeile gelangen in den Entwurf.", "Name, company, dates, duties, assessments and letter details form the draft. The app reads the entire selected CSV in this tab for selection. Only supported fields from the chosen row enter the draft.")}</li>
    <li>${t("Eine mit Passwort verschlüsselte .zgn-Datei enthält auch ausgeblendete Felder, Sprachfassungen, eigene Profile, Quellenkennungen, ein gewähltes Logo und den erzeugten Wortlaut. Das Passwort ist nicht wiederherstellbar.", "A password-encrypted .zgn file also holds hidden fields, language versions, saved profiles, source IDs, any logo and the generated wording. A lost password cannot be recovered.")}</li>
    <li>${t("Ein für bestimmte Personen verschlüsselter Entwurf (.age) enthält dieselben Angaben, dazu deinen öffentlichen Schlüssel und den Zeitpunkt der Unterschrift. Alle Empfänger sehen darin auch die öffentlichen Schlüssel der übrigen Empfänger. Hast du vorher einen unterschriebenen Entwurf übernommen, steht auch dessen Prüfsumme (SHA-256) in der Datei, selbst wenn du seitdem alle Angaben ersetzt hast. Wer den früheren Entwurf kennt oder errät, erkennt ihn daran als Vorlage. „Neu“ oder „Datei → Arbeitsdaten leeren“ entfernt die Prüfsumme. Schlüsseldateien und Kontakte speichert die App nicht im Browser.", "A draft encrypted for specific people (.age) holds the same data plus your public key and the time of signing. All recipients can also see the public keys of the other recipients in it. If you loaded a signed draft before, the file also contains its checksum (SHA-256), even after you replace every entry. Anyone who knows or guesses the earlier draft can tell that yours is based on it. “Neu” or “Datei → Arbeitsdaten leeren” removes the checksum. The app stores no key files or contacts in the browser.")}</li>
    <li>${t("Word, Druck und PDF sind unverschlüsselt. Word und Entwurf enthalten das gewählte Logo im Original, möglicherweise mit Bildmetadaten. Bildmetadaten vor der Verwendung entfernen.", "Word, print and PDF output are unencrypted. Word and the draft contain the original logo file, possibly with image metadata. Remove metadata first or use a clean image.")}</li>
    <li>${t("Die App speichert Entwürfe nicht automatisch. „Datei → Arbeitsdaten leeren“ verwirft die aktuelle Bearbeitung. Downloads, Druckaufträge, Browserwiederherstellung, Erweiterungen und Sicherungen separat prüfen.", "The app does not autosave drafts. “Datei → Arbeitsdaten leeren” clears the current work. Manage downloads, print jobs, browser recovery, extensions and backups separately.")}</li>
  </ul>
  <h3>${t("Verantwortung und Kontakt", "Responsibility and contact")}</h3>
  <p>${t("Die Kontaktdaten der für dieses private Projekt verantwortlichen Person findest du im", "You can contact the person responsible for this private project using the details in the")} ${contact}. ${t("Bitte sende keine Personaldaten oder Zeugnisse per E-Mail und veröffentliche sie auch nicht auf GitHub.", "Please do not send personnel data or references by email or post them on GitHub.")}</p>
  <details><summary>${t("Hosting, Rechtsgrundlage und deine Rechte", "Hosting, legal basis and your rights")}</summary>
    <p>${t(
      "Die verantwortliche Person hat ein berechtigtes Interesse daran, die private Projektseite zuverlässig bereitzustellen und vor Missbrauch zu schützen (Art. 6 Abs. 1 Buchst. f DSGVO). Der Online-Abruf erfordert Verbindungsdaten. Das Projekt führt kein eigenes Zugriffsprotokoll. GitHub verarbeitet technische Daten auch in den USA. Die Speicherdauer hängt vom Zweck und von gesetzlichen Pflichten ab. Einzelheiten zu Fristen, internationalen Übermittlungen, Garantien und Kontakt stehen bei GitHub.",
      "The person running this private project has a legitimate interest in making the site available and preventing abuse (Art. 6(1)(f) GDPR). Online access requires connection data. The project keeps no separate access logs. GitHub processes technical data in several countries, including the US. Retention depends on purpose and legal obligations. GitHub explains retention, international transfers, safeguards and contact options.",
    )} ${privacy}</p>
    <p>${t(
      "Je nach Voraussetzungen bestehen Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung und Datenübertragbarkeit sowie auf Beschwerde bei einer Aufsichtsbehörde. Bei berechtigten Interessen kannst du aus Gründen deiner besonderen Situation widersprechen. Wende dich an den jeweils Verantwortlichen.",
      "Where applicable, you may request access, correction, erasure, restriction or portability and complain to a supervisory authority. You may object to processing based on legitimate interests on grounds relating to your particular situation. Contact the relevant controller.",
    )} ${gdpr}</p>
  </details>
  <p>${t(
    "Online bitte nur mit erfundenen Daten testen. Wer echte Daten verarbeitet, muss Berechtigung, Rechtsgrundlage, Informationspflichten, Zugriff und Löschfristen selbst klären. Die App trifft keine Personalentscheidungen und erteilt keine fachliche oder rechtliche Freigabe.",
    "Please use fictional data online. Anyone handling real data must establish authorisation, a lawful basis, required notices, access controls and retention periods. This app makes no personnel decisions and provides no professional or legal approval.",
  )}</p>`;
}

function licenceText(t) {
  const m = esco.meta;
  const terms = outside(m.terms, t("ESCO-Bedingungen, Abschnitt B", "ESCO terms, section B"));
  const decision = outside(
    "https://eur-lex.europa.eu/eli/dec/2011/833/oj",
    t("Beschluss 2011/833/EU", "Decision 2011/833/EU"),
  );
  const overview = outside(
    $("#repository").href + "/blob/main/docs/NUTZUNG.md",
    t("Hinweise zum Projekt", "Project notes (German)"),
  );
  const notices = outside(
    $("#repository").href + "/blob/main/THIRD_PARTY_NOTICES.md",
    t("Alle Quellen auf GitHub", "All sources on GitHub"),
  );
  return `<p>${t(
    "Der Zeugnisgenerator ist ein persönliches Projekt von GodModeAI2025. Du kannst ihn kostenlos ausprobieren und offline verwenden. Die folgenden Lizenzen gelten jeweils für die genannten Bestandteile. Sie erteilen keine pauschale Lizenz für das Gesamtprojekt.",
    "GodModeAI2025 shares this personal project for you to try free of charge, online or offline. Each licence below covers the specific data or tool it identifies. These notices do not grant a licence for the project as a whole.",
  )} ${overview}</p>
  <h3>${t("Textbausteine und Zeugnisse", "Wording and references")}</h3>
  <p>${t(
    "Bewertungen und Musteraufgaben wurden für dieses Projekt mit KI-Unterstützung formuliert. Vier übliche deutsche Zufriedenheitsformeln stehen auch in der Prüfliste. Die Prüfung kontrolliert Eingaben nach festen Regeln. Menschen wählen Aufgaben und Noten und prüfen jedes Zeugnis.",
    "Assessment wording and sample duties were drafted for this project with AI assistance. Four common German assessment phrases also occur in the checking list. The tool applies fixed checks. People choose duties and grades and must review each reference.",
  )}</p>
  <p>${t(
    "Nur berechtigt verwendete Texte, Personendaten und Logos einfügen. Beim Kopieren aus anderen Quellen die jeweiligen Bedingungen gesondert prüfen. Die App ermittelt keine Rechte an eigenen Eingaben.",
    "Use only authorised text, personal data and logos. Check the terms of any other sources you copy from. This tool cannot verify rights in user input.",
  )}</p>
  <h3>ESCO ${esc(m.version)} · ${esc(m.rights)}</h3>
  <p lang="en">${esc(m.credit)}</p>
  <p>${esc(t(m.de, m.en))} ${t("Datenstand", "Snapshot")} ${esc(m.retrieved)}.</p>
  <p>${t(
    "Die mit ESCO gekennzeichneten Berufsbilder wurden für dieses Projekt mit WorkMCP abgerufen. Quelle und Änderungen müssen erkennbar bleiben. Die Quellenangabe bedeutet keine Prüfung oder Empfehlung durch die Europäische Kommission.",
    "WorkMCP retrieved the profiles marked ESCO for this project. Keep the source and changes clearly identified. No review or endorsement by the European Commission is implied.",
  )}</p>
  <p>${t(
    "Bei Übernahme aus ESCO erscheint der folgende Hinweis mit Quelle, Version und Bearbeitung im Zeugnis. Für manuell eingefügte ESCO-Inhalte unter „Brief“ aktivieren. Auch beim Weiterbearbeiten beibehalten.",
    "Selecting ESCO content adds the notice below with the source, version and adaptation to the reference. For manually inserted ESCO material enable the credit under “Brief”. Keep it when editing further.",
  )}</p>
  <p class="notice-quote" lang="en">${esc(m.publication)}</p>
  <p>${terms} · ${decision} · ${outside("https://esco.ec.europa.eu/", "ESCO")}</p>
  <p class="small">${t("Ergänzend, soweit anwendbar", "Additional terms where applicable")} · ${outside("https://commission.europa.eu/legal-notice_en", t("EU-Rechtehinweis", "EU legal notice"))} · ${outside("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")}</p>
  <h3>${t("MIT-Projekte und Lizenztexte", "MIT projects and licence terms")}</h3>
  <p>${t(
    "Fünf Projekte liefern Rubriken, Suchbegriffe und kurze Prüfhilfen. WorkMCP diente zum Aufbau des Katalogs. Die Einträge unten zeigen, was aus welchem Projekt stammt. Bei Kopien oder wesentlichen Teilen die jeweiligen Copyright- und Erlaubnisvermerke beibehalten. Für die ESCO-Daten gelten die oben verlinkten Bedingungen.",
    "Five projects contributed categories, search terms and short wording checks. WorkMCP helped build the catalogue. Each entry below describes the contribution and includes its licence. Retain the copyright and permission notices in copies or substantial portions. The terms linked above apply to the ESCO data.",
  )} ${notices}</p>
  ${mit.projects
    .map((p) => {
      const base = "https://github.com/" + p.repo;
      const files = Object.keys(p.files)
        .map((path) => outside(base + "/blob/" + p.ref + "/" + path, path))
        .join(" · ");
      return `<details><summary>${esc(p.repo)} · MIT</summary>
      <p>${esc(t(p.de, p.en))}</p>
      <p class="small">${outside(base + "/tree/" + p.ref, "Commit " + p.ref.slice(0, 12))} · ${files}</p>
      <pre lang="en"></pre></details>`;
    })
    .join("")}
  <h3>${t("Verschlüsselung für Empfänger", "Encryption for recipients")}</h3>
  <p>${t(
    "Für den freiwilligen Austausch mit bestimmten Personen sind sechs Pakete eingebettet. Fünf stehen unter der MIT-Lizenz, age-encryption unter einer BSD-Lizenz mit drei Klauseln.",
    "Six packages are embedded for the optional exchange with specific people. Five use the MIT licence, age-encryption uses the three-clause BSD licence.",
  )}</p>
  <details><summary>noble, scure, age-encryption · MIT, BSD-3-Clause</summary>
    <p class="small">${[
      ["paulmillr/noble-ciphers", "@noble/ciphers"],
      ["paulmillr/noble-curves", "@noble/curves"],
      ["paulmillr/noble-hashes", "@noble/hashes"],
      ["paulmillr/noble-post-quantum", "@noble/post-quantum"],
      ["paulmillr/scure-base", "@scure/base"],
      ["FiloSottile/typage", "age-encryption"],
    ]
      .map(([repo, name]) => outside("https://github.com/" + repo, name))
      .join(" · ")}</p>
    <pre lang="en"></pre></details>`;
}

function noticeFromLink() {
  const routes = new Map([
    ["#datenschutz", ["privacy", false]],
    ["#privacy", ["privacy", true]],
    ["#lizenzen", ["licences", false]],
    ["#licences", ["licences", true]],
  ]);
  const target = routes.get(location.hash);
  if (target && !$("#modal").open) openNotice(...target);
}
