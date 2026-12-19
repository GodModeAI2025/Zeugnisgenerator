# Praxistest der Datenquellen

**Privates, nicht kommerzielles Projekt** · [Hinweise zum Projekt](NUTZUNG.md) · [Quellen und Lizenzen](../THIRD_PARTY_NOTICES.md)

**Eine feste Textliste reicht für die Konsistenzprüfung nicht aus.** Ein Treffer kann eine Tätigkeit beschreiben, eine Bewertung wiederholen oder nur Teil einer längeren Formel sein. Der Generator muss die ausgewählte Bewertung unabhängig vom Wortlaut speichern. Bei einem Widerspruch zeigt er die Stelle zur Überprüfung an.

## Was die Suche in 25 fiktiven Zeugnissen findet

| Verfahren | Zeugnisse mit Treffer | Beobachtung |
| --- | ---: | --- |
| [DoZii, Hauptformeln](https://github.com/haZiinstinct/DoZii/blob/c6142ddba93ebdf39c8aea4b7e7d79a249f79f0f/src/shared/zeugnis-formel.ts) | **21 / 25** | 19 eindeutige Ergebnisse, zwei Fälle mit unterschiedlichen Stufen im Text, vier ohne Hauptformel. |
| [DACH-Decoder, Gesamturteil](https://github.com/DACHDigitalwerk/arbeitszeugnis-geheimcode-decoder-dach/blob/56183ec2c257af06eea45cfaa2332adfba5c3336/decoder.js) | **15 / 25** | Achtmal wurde eine längere Formel zusätzlich als kürzere gezählt. In zehn Fällen gab die Funktion trotz null Treffern in allen Kategorien eine 3 aus. |
| [Kleemans, CSV](https://github.com/akleemans/zeugnisanalyse/blob/44cd533d00bb50e48626606e369a29c7781d833f/zeugnissprache.csv) | **0 / 25** | Keines der 144 Fragmente kam wortgleich nach Normalisierung vor. Die Kategorien sind als Planungshilfe weiterhin brauchbar. |

Die Angaben messen **Texttreffer**. Sie sind keine Erfolgsquote für die Bewertung von Personen. Die 25 Beispiele aus [Klotzkette](https://github.com/Klotzkette/arbeitszeugnispruefer-skill/blob/d2e63669a17b031eeb0738a99135dcb007e3a2e9/testakten/README.md) sind eigens erstellte Testfälle. Der [Erwartungshorizont](https://github.com/Klotzkette/arbeitszeugnispruefer-skill/blob/d2e63669a17b031eeb0738a99135dcb007e3a2e9/testakten/TESTFALL-MATRIX.md) bezieht sich auf den jeweiligen Gesamttext. Eine isolierte Hauptformel und eine Gesamtbewertung sind verschiedene Messgrößen. Für den Vergleich wurden keine echten Zeugnisse verwendet.

### Was im Alltag schiefgehen kann

| Eigener Kontrollsatz | DACH-Ausgabe | DoZii-Hauptformel | Konsequenz für die Anwendung |
| --- | --- | --- | --- |
| Alex betreute drei Standorte. | 3 ohne Fundstelle | – | Ohne Bewertung nichts ergänzen. |
| Alex erfüllte die Aufgaben stets zu unserer vollen Zufriedenheit. | 2,5 aus zwei Treffern | 2 | Längsten passenden Ausdruck je Stelle auswerten. |
| Alex erfüllte die Aufgaben nicht zu unserer vollen Zufriedenheit. | 3 | – | Verneinung markieren und manuell klären. |
| Alex erfüllte die Aufgaben stets zur vollen Zufriedenheit. | 3 ohne Fundstelle | 2 | Auch Kurzformen berücksichtigen. |
| Die Befragung zur Zufriedenheit der Gäste gehörte zum Aufgabengebiet. | 3 ohne Fundstelle | 4 | Tätigkeiten und Beurteilung getrennt halten. |
| Alex betreute den Kundendienst stets zu unserer vollen Zufriedenheit. Die Dokumentation erledigte Alex zu unserer Zufriedenheit. | 3 | 2 und 4 | Die Bereiche einzeln zeigen und keine Durchschnittsnote einsetzen. |

### Gegenprobe mit einem anderen Katalog

Von den **16 deutschen Gesamturteilen** in [Purnamas JSON](https://github.com/purnama/recommendation-letter/blob/fc37af4ec46be5a9a760903c25af9619b30cc4e0/i18n/de.json) erkennen beide Verfahren nur acht. Bei `mangelhaft.1` erkennen beide eine 4, obwohl die Quellgruppe der 5 entspricht. Bei zwei guten Varianten trifft die DACH-Liste zugleich die kürzere Form der Stufe 3. Die Note aus dem Text zurückzurechnen wäre selbst beim Export des eigenen Katalogs unzuverlässig.

## Methode und Einzelbefunde

Geprüft am 18. Dezember 2026 mit Node.js 24.19.0 und Poppler 26.04.0. Die isolierten Prüffunktionen wurden vor dem lokalen Lauf gelesen. Keine Installation oder Ausführung der Gesamtanwendungen, kein Modellaufruf. Die geprüften Dateiversionen sind in den Links fixiert.

1. Im Verzeichnis `testakten` die 25 einzelnen PDFs mit dem Namensanfang `Arbeitszeugnis_` aus dem angegebenen Klotzkette-Stand auswählen. Sammel-PDFs auslassen. Pro Datei mit `pdftotext -enc UTF-8 datei.pdf -` die Textebene auslesen. Trennungen und Kopfzeilen können die Treffer beeinflussen.
2. Den vollständigen Text jeweils an `findZeugnisFormeln(text)` aus DoZii übergeben. Aus `matches` nur die Treffer mit `kind === "hauptformel"` in der Reihenfolge des Texts auswerten. Das Flag `ambiguous` separat betrachten.
3. Denselben Text mit `analyzeZeugnis(text)` aus dem DACH-Decoder und den zugehörigen [34 Einträgen](https://github.com/DACHDigitalwerk/arbeitszeugnis-geheimcode-decoder-dach/blob/56183ec2c257af06eea45cfaa2332adfba5c3336/codes.json) prüfen. Für die Spalte „Treffer“ die IDs mit der Kategorie `Gesamturteil` auswählen. Die Ausgabe `overallGrade` kann auch andere Kategorien enthalten. Null Treffer anhand von `totalPhrasesMatched` erkennen.
4. Bei der CSV das zweite Feld jeder Zeile als Zeichenfolge suchen. Text und Suchbegriff vorher mit der DACH-Funktion `normalize` vereinheitlichen. Dieselben Verfahren auf die unveränderten Zeichenketten unter `form.overallVariants` anwenden. Für die Kontrollsätze den sichtbaren Wortlaut verwenden.

| Fall | Treffer im DACH-Gesamturteil | DACH-Ausgabe | DoZii-Hauptformeln |
| --- | --- | ---: | --- |
| 01 | – | 3 (Ersatzwert) | – |
| 02 | – | 3 (Ersatzwert) | 2 |
| 03 | – | 3 (Ersatzwert) | 3 |
| 04 | – | 3 (Ersatzwert) | – |
| 05 | – | 3 (Ersatzwert) | – |
| 06 | – | 3 (Ersatzwert) | 2 |
| 07 | – | 3 (Ersatzwert) | 2, 3 · mehrdeutig |
| 08 | – | 3 (Ersatzwert) | 4 |
| 09 | – | 3 (Ersatzwert) | 2, 3, 2 · mehrdeutig |
| 10 | – | 3 (Ersatzwert) | – |
| 11 | `ges_1` | 1 | 1 |
| 12 | `ges_3` | 3 | 3 |
| 13 | `ges_1` | 1 | 1 |
| 14 | `ges_2`, `ges_3` | 2,5 | 2 |
| 15 | `ges_4`, `ges_5b` | 4,5 | 5 |
| 16 | `ges_2`, `ges_3` | 2,5 | 2 |
| 17 | `ges_4` | 4 | 4 |
| 18 | `ges_2`, `ges_3` | 2,5 | 2 |
| 19 | `ges_1` | 1 | 1 |
| 20 | `ges_2`, `ges_3` | 2,5 | 2 |
| 21 | `ges_2`, `ges_3` | 2,5 | 2 |
| 22 | `ges_1` | 1 | 1 |
| 23 | `ges_4`, `ges_5b` | 4,5 | 5 |
| 24 | `ges_2`, `ges_3` | 2,5 | 2 |
| 25 | `ges_3` | 3 | 3 |

| Katalogschlüssel | Treffer im DACH-Gesamturteil | DACH-Ausgabe | DoZii-Hauptformeln |
| --- | --- | ---: | --- |
| sehr-gut.1 | `ges_1` | 1 | 1 |
| sehr-gut.2 | `ges_1` | 1 | 1 |
| sehr-gut.3 | – | 3 (Ersatzwert) | – |
| gut.1 | `ges_2`, `ges_3` | 2,5 | 2 |
| gut.2 | `ges_2`, `ges_3` | 2,5 | 2 |
| gut.3 | – | 3 (Ersatzwert) | – |
| befriedigend.1 | `ges_3` | 3 | 3 |
| befriedigend.2 | `ges_3` | 3 | 3 |
| befriedigend.3 | – | 3 (Ersatzwert) | – |
| ausreichend.1 | `ges_4` | 4 | 4 |
| ausreichend.2 | – | 3 (Ersatzwert) | – |
| ausreichend.3 | – | 3 (Ersatzwert) | – |
| mangelhaft.1 | `ges_4` | 4 | 4 |
| mangelhaft.2 | – | 3 (Ersatzwert) | – |
| ungenugend.1 | – | 3 (Ersatzwert) | – |
| ungenugend.2 | – | 3 (Ersatzwert) | – |

[Zurück zur Quellenbewertung](MIT-QUELLEN.md)
