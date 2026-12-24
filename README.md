# Zeugnisgenerator

**Privates, nicht kommerzielles Projekt von GodModeAI2025.** Mit dem Zeugnisgenerator kannst du Arbeitszeugnisse auf Deutsch und Englisch entwerfen. Du kannst ihn kostenlos und ohne Anmeldung ausprobieren.

[**Generator öffnen**](https://godmodeai2025.github.io/Zeugnisgenerator/) · [Offline-Datei herunterladen](https://github.com/GodModeAI2025/Zeugnisgenerator/raw/refs/heads/main/index.html) · [Hinweise zum Projekt](docs/NUTZUNG.md) · [Datenschutz](docs/DATENSCHUTZ.md) · [Quellen und Lizenzen](THIRD_PARTY_NOTICES.md) · [Impressum](https://godmodeai2025.github.io/MarkZimmermann/)

**Online mit fiktiven Daten testen.** Die Startseite öffnet direkt den Generator. GitHub Pages [protokolliert beim Abruf die IP-Adresse](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection). Deine Eingaben, Dateien und Passwörter verarbeitet das Werkzeug im Browser. Es übermittelt sie weder an GitHub noch an einen KI-Dienst. Für die berechtigte Arbeit mit echten Angaben die unveränderte HTML-Datei herunterladen und lokal öffnen. Sie enthält die Anwendung, die Kataloge und alle Lizenztexte. Eine Installation ist nicht erforderlich.

**English.** A private, non-commercial project by GodModeAI2025 for drafting German and English employment references. You can try it free of charge without signing in. Use fictional data online. GitHub Pages logs IP addresses. Download and open the HTML file locally to work offline. The generator processes entries in the browser. Drafts can optionally be signed and encrypted for specific people. Review all wording before use. [Privacy](https://godmodeai2025.github.io/Zeugnisgenerator/#privacy) · [Sources and licences](https://godmodeai2025.github.io/Zeugnisgenerator/#licences) · [Legal notice](https://godmodeai2025.github.io/MarkZimmermann/)

**Erprobungsstand.** Die Texte sind Vorschläge ohne arbeitsrechtliche Freigabe. Zunächst mit fiktiven Angaben arbeiten. Vor der Weitergabe Tätigkeiten, Aussage der Bewertung, Übersetzungen, Berechtigung und Seitenumbrüche prüfen.

![Entwurf und Vorschau eines fiktiven Arbeitszeugnisses](docs/Vorschau.png)

## Was in der Datei steckt

| Datenbestand | Umfang | Verwendung |
| --- | ---: | --- |
| [Redaktionelle Berufsbilder](daten/katalog.json) | 100 Profile mit 400 Aufgabenpaaren | Je vier einzeln auswählbare Aufgaben in acht Bereichen |
| [Redaktionelle Bewertungen](daten/katalog.json) | 300 Formulierungspaare | 30 Kriterien × 5 Stufen × 2 Varianten, mit Zeitformen für laufende und beendete Beschäftigung |
| [ESCO über WorkMCP](daten/esco.json) | 3.039 Berufe | Gemeinsame ESCO-Kennungen für DE und EN, zusätzlich 15.782 deutsche und 29.820 englische Suchbezeichnungen |
| Praktische Fähigkeiten aus ESCO | 10.181 Paare | Als bearbeitete Tätigkeitsvorschläge in 89.260 Zuordnungen zu Berufen |
| Wissensgebiete aus ESCO | 3.147 Paare | Gesonderte Auswahl für Ausbildungszeugnisse |
| [MIT-Projekte](daten/mit.json) | 6 | Rubriken, Suchbegriffe, Hinweise auf Formeln und Datenaufbereitung mit WorkMCP |

Ein Paar umfasst jeweils Deutsch und Englisch. Die eigenen Profile können dieselben Berufsfelder betreffen wie ESCO. Die Zuordnungen zählen Verbindungen zwischen Berufen und Kompetenzen. Ein Text kann bei mehreren Berufen vorgeschlagen werden.

## In vier Schritten zum Entwurf

1. **Person.** Starte mit dem Beispiel oder wähle **Neu** für leere Felder. Erfasse Person und Unternehmen oder wähle über **Datei → Person aus CSV übernehmen** einen Datensatz. Für ein einfaches Zeugnis schalte **Leistung und Verhalten beurteilen** aus.
2. **Werdegang.** Lege die Stationen chronologisch an. Öffne **Berufsbild auswählen** und suche etwa nach „Projektmanagement“, „ICT project manager“ oder „Qualitätssicherung“. Grenze die Suche nach Quelle oder Bereich ein. Wähle ausschließlich belegte Aufgaben. Bei bestehenden Stationen ergänzt die App standardmäßig die Auswahl. Das Ersetzen von Tätigkeiten oder Funktion erfordert eine Bestätigung. Aufgaben stehen zeilenweise in den Textfeldern. Eigene Profile lassen sich im Entwurf merken.
3. **Beurteilung.** Wähle bei Bedarf **Kriterien auswählen**. 24 Themen ergänzen die sechs Grundkriterien einschließlich optionaler Führung. Führungsverantwortung aktiviert auch die Auswahl von Delegation und Personalentwicklung. Vergib jede Note selbst. Ein zweiter Klick hebt sie auf. Über **Wortlaut A** oder **Wortlaut B** lassen sich die Varianten direkt im Dialog vergleichen. Ein Wechsel gilt für beide Sprachen und behält die Stufe bei.
4. **Brief.** Ergänze Ort, Datum, Unterschrift, Logo und Fußzeile. Dank und Wünsche sowie ein Anschreiben sind optional. Über **DE**, **EN** oder **Beide** legst du fest, welche Fassungen du siehst und exportierst. Freitexte, Funktionsbezeichnungen und eigene Aufgaben je Sprache pflegen.

![Zweisprachige Profilsuche mit ESCO-Kennungen](docs/Berufssuche.png)

**Exportieren** erzeugt ein bearbeitbares Word-Dokument oder öffnet den Druckdialog. Für ein PDF dort „Als PDF speichern“ wählen. Vor dem Speichern die Seitenumbrüche kontrollieren und bei Bedarf die zusätzlichen Kopf- und Fußzeilen des Browsers ausschalten. Der Druck stellt die Fußzeile am Ende des jeweiligen Dokuments dar. Word verwendet eine Seitenfußzeile. Das Werkzeug unterschreibt diese Ausgaben nicht und versendet nichts.

## Woher kommen die Vorschläge?

Die deutschen und englischen Vorschläge wurden für dieses private Projekt mit KI-Unterstützung formuliert. Sie enthalten auch gebräuchliche Zeugnisformeln. Der Generator setzt die Texte nach deiner Auswahl zusammen und vergibt keine Noten. Echte Zeugnisse, Stellenanzeigen und fremde Vorlagensammlungen wurden nicht importiert.

This service uses the ESCO classification of the European Commission.

Der bearbeitete ESCO-Auszug in Version 1.2.1 stammt aus dem öffentlichen Dienst der Europäischen Kommission. Die Anwendung zeigt die Kernaussagen der [besonderen Bedingungen in Abschnitt B](https://esco.ec.europa.eu/en/use-esco/download/privacy-statement) über **Quellen & Lizenzen** an. Bei einer Übernahme aus ESCO enthält die jeweilige Zeugnisfassung automatisch einen Quellen- und Bearbeitungshinweis. Er bleibt auch nach Textänderungen erhalten. Bei selbst eingefügten ESCO-Texten unter **Brief** die manuelle Quellenangabe aktivieren. Den Vermerk bei späterer Bearbeitung in Word erhalten.

Die [vollständigen Lizenzhinweise](THIRD_PARTY_NOTICES.md) sind auch in der Offline-Datei enthalten. Die jeweiligen Bedingungen gelten für die genannten Bestandteile. Sie erteilen keine pauschale Lizenz für das Gesamtprojekt. Bitte verwende eigene Ergänzungen, Logos und CSV-Dateien nur, wenn du dazu berechtigt bist.

## Entwürfe und Datenschutz

[Was beim Aufruf, Import und Export passiert](docs/DATENSCHUTZ.md) · [Datenschutzhinweise im Generator](https://godmodeai2025.github.io/Zeugnisgenerator/#datenschutz)

- Die Anwendung speichert im Browser keine Entwürfe. **Datei → Entwurf verschlüsselt sichern** erstellt eine passwortgeschützte `.zgn`-Datei mit den Eingaben einschließlich ausgeblendeter Felder, eigener Berufsbilder, ESCO-Kennungen der Auswahl und des erzeugten Wortlauts. Ein starkes, eigenständiges Passwort verwenden. Es gibt keine Wiederherstellung.
- Zum Öffnen die Datei unter **Datei → Entwurf öffnen** wählen. Falls eine neue Version andere Formulierungen erzeugt, fragt die Anwendung vor der Übernahme. Zum Wiederherstellen des alten Wortlauts die ursprüngliche HTML-Version behalten.
- Unter **Datei → Mit bestimmten Personen austauschen** lässt sich ein Entwurf post-quantensicher für ausgewählte Personen verschlüsseln und unterschreiben. Das ist freiwillig. Dafür braucht jede Person eine eigene Schlüsseldatei mit Passwort. Fingerabdruck und öffentliche Datei lassen sich daraus jederzeit erneut abrufen. Schlüssel weg heißt Entwurf weg. Die Unterschrift ist keine qualifizierte elektronische Signatur. [So läuft der Austausch](docs/NUTZUNG.md#mit-bestimmten-personen-austauschen)
- **Arbeitsdaten leeren** entfernt die aktuelle Bearbeitung aus dem Tab. Heruntergeladene Entwürfe, CSV-Dateien, unverschlüsselte Word- und PDF-Exporte und Sicherungen bleiben erhalten. Aufbewahrung und Löschung dieser Dateien liegen außerhalb der App.
- Kläre vor der Arbeit mit persönlichen Daten, welche Angaben du verwenden darfst, wer Zugriff auf deine Dateien hat und wann du sie löschst. Die App verwaltet keine Zugriffsrechte oder Löschfristen.

## CSV und Katalogpflege

Der Import liest UTF-8 mit Semikolon, Komma oder Tabulator. Unter **CSV importieren** gibt es eine fiktive Beispieldatei. Pflichtspalte ist `Name`, alternativ `Vorname` und `Nachname`. Weitere Felder sind `Unternehmen`, `Beginn`, `Ende`, `Funktion`, `Aufgaben`, `Funktion_EN` und `Aufgaben_EN`. Datumsformate sind `TT.MM.JJJJ` und `JJJJ-MM-TT`. Eine Auswahl beginnt ohne Bewertungen der vorherigen Person. Der Browser liest zur Auswahl die ganze CSV-Datei. Deshalb nur tatsächlich benötigte Zeilen und Spalten bereitstellen.

Quellen in [src](src) und [daten](daten) bearbeiten. Ausgenommen ist der fertige Verschlüsselungsbaustein `src/schutz.js`, dessen Prüfsumme der Build kontrolliert. Die fertige HTML-Datei und die Hinweisseite werden daraus erzeugt. Ein lokaler Build benötigt keine Netzwerkverbindung.

```sh
node tools/katalog.mjs --write
node tools/katalog.mjs
node --test tests/model.test.mjs
python3 -B tests/test_esco.py
```

Die [Datenbeschreibung](docs/DATENBASIS.md) dokumentiert Herkunft, Auswahl, Grenzen und den optionalen Neuaufbau mit WorkMCP. Die früheren [Rechercheergebnisse](docs/bestand.json) zählen die untersuchten Fremddateien. Welche Inhalte im Generator stecken, zeigt die Tabelle oben.

## Dokumentation und Betrieb

[Datenbasis und Nachbau](docs/DATENBASIS.md) · [Prüfergebnisse](docs/TESTS.md) · [Funktionsumfang](docs/AUFTRAG.md) · [MIT-Recherche](docs/MIT-QUELLEN.md) · [Vergleich von Prüfern](docs/PRAXISTEST.md)

GitHub Pages stellt die öffentliche Seite dieses privaten Projekts aus dem Stamm von `main` bereit. `.nojekyll` sorgt für die statische Auslieferung der gebauten Datei.

**Bitte keine Personaldaten oder echten Dateien in Issues, Pull Requests und Screenshots veröffentlichen.** Für Fehlermeldungen die Funktion „Beispiel laden“ oder frei erfundene Daten verwenden.
