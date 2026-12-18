# Zeugnisgenerator

**Arbeitszeugnisse lokal im Browser entwerfen.** Lade [index.html](index.html) über die Download-Schaltfläche von GitHub herunter und öffne die Datei im Browser. Wie bei [Echo](https://github.com/GodModeAI2025/Echo) genügt eine HTML-Datei. Der Generator braucht keine Installation, keinen Server und keinen KI-Dienst.

[MIT-Recherche](docs/MIT-QUELLEN.md) · [Praxistest mit 25 fiktiven Zeugnissen](docs/PRAXISTEST.md) · [Eigener Musterkatalog](daten/katalog.json) · [Projektauftrag](docs/AUFTRAG.md) · [Tests](docs/TESTS.md)

**Erprobungsstand.** Die Texte sind eigene Formulierungsvorschläge ohne arbeitsrechtliche Freigabe. Bitte zunächst mit fiktiven Angaben arbeiten. Die Hinweise im Generator prüfen ausgewählte Merkmale und ersetzen keine fachliche Prüfung des Einzelfalls.

![Entwurf und Vorschau eines fiktiven Arbeitszeugnisses](docs/Vorschau.png)

## In vier Schritten zum Entwurf

1. **Person.** Starte mit dem Beispiel oder wähle **Neu** für leere Felder. Erfasse Person und Unternehmen oder wähle über **Datei → Person aus CSV übernehmen** einen Datensatz aus. Für ein einfaches Zeugnis schalte **Leistung und Verhalten beurteilen** aus.
2. **Werdegang.** Lege die Stationen in zeitlicher Reihenfolge an. Pro Zeile steht eine Aufgabe. **Berufsbild auswählen** bietet zehn Muster und die im Entwurf gemerkten eigenen Berufsbilder. Bei der Übernahme werden Funktion und Aufgaben dieser Station in beiden Sprachen ersetzt. Entferne alle Tätigkeiten, die die Person nicht ausgeübt hat.
3. **Beurteilung.** Wähle die Noten je Kriterium. Führung ist optional. Das Gesamturteil wählst du selbst. Ein zweiter Klick hebt eine Auswahl auf. Die Hinweise unter der Vorschau machen beispielsweise auf fehlende Bewertungen oder größere Notenabstände aufmerksam.
4. **Brief.** Ergänze Ort, Datum, Unterschrift, Logo und Fußzeile. Dank und Wünsche sowie ein Anschreiben sind optional. Über **DE**, **EN** oder **Beide** legst du fest, welche Fassungen du siehst und exportierst. Freitexte, Funktionsbezeichnungen und eigene Aufgaben bitte je Sprache pflegen.

**Exportieren** erzeugt ein bearbeitbares Word-Dokument oder öffnet den Druckdialog. Für ein PDF dort „Als PDF speichern“ wählen. Vor dem Speichern die Seitenumbrüche kontrollieren und bei Bedarf die zusätzlichen Kopf- und Fußzeilen des Browsers ausschalten. Der Druck stellt die Fußzeile am Ende des jeweiligen Dokuments dar. Word verwendet eine Seitenfußzeile. Das Werkzeug signiert oder versendet nichts.

## Entwürfe und Datenschutz

- Die Anwendung speichert im Browser keine Entwürfe. **Datei → Entwurf verschlüsselt sichern** erstellt eine passwortgeschützte `.zgn`-Datei mit den Eingaben einschließlich ausgeblendeter Felder, eigener Berufsbilder und des erzeugten Wortlauts. Ein starkes, eigenständiges Passwort verwenden. Es gibt keine Wiederherstellung.
- Zum Öffnen die Datei unter **Datei → Entwurf öffnen** wählen. Falls eine neue Version andere Formulierungen erzeugt, fragt die Anwendung vor der Übernahme. Zum Wiederherstellen des alten Wortlauts die ursprüngliche HTML-Version behalten.
- **Arbeitsdaten leeren** entfernt die aktuelle Bearbeitung aus dem Tab. Heruntergeladene Entwürfe, CSV-Dateien, unverschlüsselte Word- und PDF-Exporte und Sicherungen bleiben erhalten. Aufbewahrung und Löschung dieser Dateien liegen außerhalb der App.
- Vor einer betrieblichen Nutzung sind Freigaben für die Inhalte, Prüfung der Datenverarbeitung und ein Löschkonzept erforderlich. Es gibt keine Zugriffsrollen, keinen verbindlichen Freigabeprozess und keine automatische Fristenverwaltung.

## CSV und Katalogpflege

Der Import liest UTF-8 mit Semikolon, Komma oder Tabulator. Unter **CSV importieren** gibt es eine fiktive Beispieldatei. Pflichtspalte ist `Name`, alternativ `Vorname` und `Nachname`. Weitere Felder sind `Unternehmen`, `Beginn`, `Ende`, `Funktion`, `Aufgaben`, `Funktion_EN` und `Aufgaben_EN`. Datumsformate sind `TT.MM.JJJJ` und `JJJJ-MM-TT`. Eine Auswahl beginnt ohne Bewertungen der vorherigen Person.

Der [Katalog](daten/katalog.json) enthält **30 DE/EN-Bewertungspaare** für sechs Kriterien mit je fünf Stufen und **30 DE/EN-Aufgabenpaare** für zehn Berufsbilder. In Verben kennzeichnet `[plant/plante]` die aktuelle und die vergangene Zeitform. Die Vorlagen verwenden eigene Texte und gebräuchliche Zufriedenheitsformeln. Die externen Kataloge aus der [Recherche](docs/MIT-QUELLEN.md) sind nicht eingebunden. Für die Textübernahme aus anderen Quellen sind Rechte und fachliche Eignung separat zu prüfen.

Nach Änderungen an `daten/katalog.json` den Datenblock der HTML-Datei aktualisieren und die [Tests](docs/TESTS.md) ausführen.

```sh
node tools/katalog.mjs --write
node tools/katalog.mjs
node --test tests/model.test.mjs
```

Der optionale Forschungsaufruf `node tools/audit.mjs --github` liest die festgelegten öffentlichen GitHub-Dateien. Der Aufruf gehört nicht zum Betrieb des Generators.
