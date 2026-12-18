# Prüfung der Beispielversion

Stand 18. Dezember 2026. Nur erfundene Daten. Die [Quellenprüfung](MIT-QUELLEN.md) und der [Vergleich der externen Prüfer](PRAXISTEST.md) sind von diesen Anwendungstests getrennt.

## Reproduzierbare Prüfungen

Im Hauptverzeichnis mit Node.js 24 ausführen. Für die ersten beiden Aufrufe werden nur Standardmodule benötigt.

```sh
node tools/katalog.mjs
node --test tests/model.test.mjs
```

- **Katalog** – Zuordnung aller sechs Kriterien, fünf unterschiedliche Formulierungen je Sprache und Kriterium, eindeutige Berufsbild-IDs und Gleichheit des JSON- und HTML-Datenstands.
- **16 Tests bestanden** – unter anderem einfache Zeugnisse, Ausbildungsziele, mehrere Stationen, Abgrenzung von Aufgaben und Bewertung, alle fünf Gesamtformeln, fehlende Angaben, zusätzliche Formeln, CSV mit Zeilenumbrüchen, Verschlüsselung, veränderte Dateien, Katalogwechsel und Struktur des Word-Pakets.
- Der Kombinationstest prüft 300 Varianten aus vier Zeugnisarten, fünf Schreibweisen für Gruppen, drei Personenbezügen und fünf Noten in beiden Sprachen. Er findet fehlende Bausteine und nicht eingesetzte Platzhalter. Er beurteilt keine sprachliche Qualität.

Für die Browserprüfung müssen Playwright und Chromium lokal verfügbar sein. Im geprüften Lauf kam Playwright 1.63.0 zum Einsatz. Bei abweichendem Chromium-Pfad lässt sich `CHROMIUM_PATH` setzen.

```sh
node tests/browser.cjs
```

Das Skript öffnet die lokale HTML-Datei offline. Es schreibt ausschließlich künstliche Testdaten in ein neues temporäres Verzeichnis und gibt dessen Pfad aus. Mit `TEST_OUTPUT` kann ein bestehendes Zielverzeichnis gewählt werden.

## Beobachtete Ergebnisse

| Prüfung | Ergebnis |
| --- | --- |
| Browser | Alle vier Schritte bei 320, 390, 768, 900, 1.120 und 1.440 Pixel Breite ohne horizontales Überlaufen der Seite. Kein HTTP-Aufruf und kein JavaScript-Fehler im geprüften Ablauf. |
| Wechsel der Person | Import eines ausgewählten CSV-Datensatzes begann mit leeren Noten. Text mit HTML-Zeichen blieb Text. |
| Bearbeitung | Eigene Rolle, zweite Station, Sprache, Sternschreibweise, Logo und Anschreiben ausprobiert. Eine fehlende Gesamtnote verhinderte den Export des qualifizierten Entwurfs. |
| Entwurf | Verschlüsselt heruntergeladen, Arbeitsdaten geleert, ein falsches Passwort abgewiesen, erneut mit dem richtigen Passwort geöffnet. Der Wortlaut der Vorschau stimmte überein. |
| DOCX | Zwei Pakete mit `unzip -t` geprüft. Alle XML- und Beziehungsdateien waren lesbar. Die macOS-Funktion `textutil` konnte beide Dokumente als Text lesen. Vier Logo-Einbindungen im zweisprachigen Paket. |
| PDF | Chromium-Druckausgabe mit einer A4-Seite für das deutsche Beispiel und vier A4-Seiten für zwei Sprachfassungen samt Anschreiben und Logo. Seiten mit Poppler gerendert. Die normalisierten Textabsätze des DOCX-Hauptteils ließen sich in der jeweils zugehörigen PDF-Datei wiederfinden. |

## Grenzen

Die Prüfungen umfassen keine visuelle Abnahme in Microsoft Word, keine realen Mobilgeräte, keine vollständige Browsermatrix, keine unabhängige Sicherheitsprüfung und keine arbeitsrechtliche Freigabe. Längere Eingaben können weitere Seiten erzeugen.

Die verschlüsselte Datei verwendet die Web Crypto API mit [PBKDF2](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey) und SHA-256, 600.000 Iterationen und einem zufälligen Salt von 16 Byte. Pro Speichervorgang kommen ein eigener [AES-GCM-Initialisierungsvektor](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) von 12 Byte und ein 256-Bit-Schlüssel zum Einsatz. Die Verschlüsselung betrifft die gespeicherte Entwurfsdatei. Beim Bearbeiten und in den endgültigen Exporten liegen Inhalte im Klartext vor.
