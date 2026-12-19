# Prüfungen des Zeugnisgenerators

**Privates, nicht kommerzielles Projekt** · Stand 19. Dezember 2026 · Nur erfundene Personendaten. [Datenbasis](DATENBASIS.md) · [Lizenztexte](../THIRD_PARTY_NOTICES.md) · [Untersuchung fremder Prüfer](PRAXISTEST.md)

## Katalog, Modell und Import

Aus dem Projektstamm mit Node.js 24 und Python ab 3.11 ausführen. Diese Prüfungen benötigen weder Netzwerk noch Fremdpakete.

```sh
node tools/katalog.mjs
node --test tests/model.test.mjs
python3 -B tests/test_esco.py
```

| Prüfung | Beobachtung |
| --- | --- |
| Anwendung und Datenbindung | Alle **29 Modelltests** bestanden. Die drei eingebetteten Datenblöcke stimmen mit den JSON-Dateien überein. Das Build-Werkzeug vergleicht den vollständigen HTML-Inhalt und die Markdown-Lizenzhinweise mit den Quelldateien. |
| Eigene Texte | Alle 300 Paare sind über Stufe, Kriterium und Variante erreichbar. Die Zeitformen werden für drei Personenbezüge in beiden Varianten eingesetzt. Es bleiben keine offenen Markierungen. 100 Profile enthalten je vier paarweise verknüpfte Aufgaben. |
| Bewertung | Der Grundtest deckt vier Zeugnisarten, fünf Gruppenschreibweisen, drei Personenbezüge und fünf Stufen ab. Geprüft sind auch einfache Zeugnisse, deaktivierte Führung, optionale Kriterien, widersprüchliche Freitexte, fehlende Übersetzungen und die Trennung von Tätigkeiten und Beurteilung. |
| ESCO | Für alle 3.039 Profile wurde je ein DE/EN-Paar samt Herkunftskennung in eine Station übernommen. Alle 123.644 Verknüpfungen verweisen auf vorhandene Einträge. Keine ungenutzten Konzepte im Auszug. Alle 10.181 Tätigkeiten haben einen deutschen und englischen Ausgabetext. |
| Import | Alle **7 Python-Tests** bestanden. Geprüft sind abweichende Sortierung, fehlende Berufe, unterschiedliche Verknüpfungen, widersprüchliche Texte, unzulässige Kennungen, Ausschluss von Eigenschaften und unerwartete Seitenzahlen. |
| Alte Dateien | Ein mit dem vorherigen Stand `27bde61` verschlüsselter zweisprachiger Beispielentwurf mit gemerktem Profil ließ sich mit unverändertem Wortlaut öffnen. Bei geänderten Katalogtexten fordert die App eine Bestätigung. |

### Herkunft und Wiederholbarkeit

Die sechs verwendeten MIT-Projekte wurden direkt anhand der fixierten GitHub-Dateien und gegen lokale Kopien geprüft. [tools/mit.mjs](../tools/mit.mjs) gleicht die Originaldateien mittels Git-Blob-ID ab und rekonstruiert die ausgewählten Schlüssel, Themen, Prüfsignale und Lizenztexte. [tools/katalog.mjs](../tools/katalog.mjs) prüft zusätzlich die SHA-256-Werte der beiden extern abgeleiteten Datenbestände. Der zweite Aufbau aus allen 76 lokal zwischengespeicherten ESCO-Seiten ergab dieselbe Datei.

[tools/textabgleich.mjs](../tools/textabgleich.mjs) vergleicht Folgen aus sieben Wörtern der eigenen Beurteilungen und Musteraufgaben mit Texten aus den untersuchten Datenfeldern von Purnama, Kleemans, verfriemelt und DACH Digitalwerk. Wörter werden normalisiert, Zeitformen eingesetzt und fremde Variablen entfernt. Die Prüfung umfasst 1.995 unterschiedliche eigene deutsche und 2.026 englische Wortfolgen. Es gab in beiden Sprachen keine identische Siebenerfolge mit der jeweiligen Vergleichsmenge. Ein zweiter Vergleich sucht auch vollständige kurze Einträge innerhalb längerer Texte. Es gab sieben deutsche Treffer mit bis zu fünf Wörtern und einen englischen Treffer mit einem Wort. Vier deutsche Gesamturteilsformeln waren identisch mit kurzen Prüfsignalen, siehe [Herkunft der Vorschläge](NUTZUNG.md#woher-kommen-die-vorschläge). Die Option `--details` zeigt die Treffer. Das Verfahren ist keine Rechteklärung.

Aufrufe und Bedingungen für eine erneute Quellenprüfung stehen in [Datenbasis](DATENBASIS.md#neuaufbau).

## Browser und Dokumente

Für den Browserlauf wurden Playwright 1.63.0 und Chromium mit abgeschaltetem Netzwerk verwendet. Bei abweichendem Chromium-Pfad lässt sich `CHROMIUM_PATH` setzen. Der Pfad zu den erzeugten Dateien wird als erste Zeile ausgegeben. Die ergänzende Exportprüfung benötigt `pdftotext` aus Poppler.

```sh
node tests/site.cjs
node tests/browser.cjs
python3 -B tests/exports.py /Pfad/zum/ausgegebenen/Testordner
```

- **Startseite.** [tests/site.cjs](../tests/site.cjs) liefert die gebaute Anwendung nur auf der lokalen Loopback-Adresse aus. Bei sechs Fensterbreiten werden Startseite, zweisprachige Datenschutz- und Lizenzdialoge, vier Direktlinks und die vollständigen MIT-Texte geprüft. Der lokale Server verzeichnete nur die Startdatei und den ausdrücklich ausgelösten HTML-Download. Dazwischen wurden fiktive Daten eingegeben, Word und PDF erzeugt und ein Entwurf verschlüsselt. Der Download war bytegleich mit der Ausgangsdatei und ließ sich ohne Netz öffnen. Mit `node tests/site.cjs --live` lässt sich stattdessen die öffentliche Projektseite mit dem lokalen Stand vergleichen. Dieser optionale Lauf benötigt eine Netzwerkverbindung.
- **Quellenkennzeichnung.** Automatische und manuelle ESCO-Vermerke werden gemeinsam nur einmal pro betroffener Fassung gesetzt. Für ausgeblendete Daten wird der Vermerk in der verschlüsselten Datei gesondert geprüft. Der Browser vergleicht jeden der sechs dargestellten Lizenztexte einschließlich der Zeilenenden mit der zugehörigen Quelle in `mit.json`.
- **Layout.** Vier Arbeitsschritte bei 320, 390, 768, 900, 1.120 und 1.440 Pixeln Breite ohne horizontales Überlaufen. Profilsuche, Tätigkeitenauswahl, Zusatzkriterien und Lizenzen zusätzlich bei 320, 390 und 1.366 Pixeln geprüft. Kein JavaScript-Fehler und keine HTTP-Anfrage im geprüften Ablauf.
- **Personenwechsel.** Der CSV-Import begann ohne frühere Noten. Text mit HTML-Zeichen blieb Text. Ein unzulässiges Datum erzeugte einen Hinweis.
- **Auswahl.** Geprüft sind Suche und Filter einschließlich fehlender Treffer, DE/EN-Funktionsbezeichnungen, manuelles Übernehmen von Aufgaben, getrennte Ausbildungskenntnisse, Quellen im Entwurf und die Auswahl der zweiten Formulierung. Der Export eines qualifizierten Zeugnisses ohne Gesamturteil blieb gesperrt.
- **Entwürfe.** Der Test öffnete verschlüsselte Dateien nach dem Leeren des Tabs, wies ein falsches Passwort zurück und verglich die Vorschau mit dem Ausgangszustand. Ein zweiter Durchlauf enthielt ESCO-Quellen und zusätzliche Beurteilungen.

| Beispiel | A4-Seiten im PDF | Im PDF wiedergefundene DOCX-Absätze | ESCO-Vermerke je Format |
| --- | ---: | ---: | ---: |
| Deutsches Muster | 1 | 14 | 0 |
| Zwei Sprachen mit Logo und Anschreiben | 4 | 52 | 0 |
| Zwei Sprachen mit ESCO und Zusatzkriterien | 2 | 36 | 2 |

Die Exportprüfung liest alle XML- und Beziehungsdateien der Word-Pakete, prüft ZIP-Integrität, externe Beziehungen, Logoanzahl und Seitenwechsel. Sie sucht jeden normalisierten Haupttextabsatz auf der zugehörigen PDF-Seite. Die ESCO-Vermerke enthalten Versionsangabe, Quelle und Bearbeitungshinweis. Die macOS-Funktion `textutil` konnte die drei Word-Dateien als Text lesen.

## Grenzen

Die Prüfungen umfassen keine visuelle Abnahme in Microsoft Word, keine realen Mobilgeräte, keine vollständige Browsermatrix, keine unabhängige Sicherheitsprüfung und keine arbeitsrechtliche Freigabe. Der maschinelle Abgleich bestätigt Struktur und Abdeckung. Er beurteilt weder die Leistung einer Person noch jede fachsprachliche Übersetzung. Lange Eingaben können zusätzliche Seiten erzeugen.

Die verschlüsselte Datei verwendet die Web Crypto API mit [PBKDF2](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey) und SHA-256, 600.000 Iterationen und einem zufälligen Salt von 16 Byte. Pro Speichervorgang kommen ein eigener [AES-GCM-Initialisierungsvektor](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) von 12 Byte und ein 256-Bit-Schlüssel zum Einsatz. Die Verschlüsselung betrifft die gespeicherte Entwurfsdatei. Beim Bearbeiten und in den endgültigen Exporten liegen Inhalte im Klartext vor.
