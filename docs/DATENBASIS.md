# Datenbasis · Deutsch und Englisch

**Privates, nicht kommerzielles Projekt** · Datenstand 18. Dezember 2026 · [Hinweise zum Projekt](NUTZUNG.md) · [Lizenztexte und Quellen](../THIRD_PARTY_NOTICES.md) · [Prüfergebnisse](TESTS.md) · [Benutzung](../README.md)

## Herkunft je Bestandteil

| Bestandteil | Herkunft und Verarbeitung | Grenze |
| --- | --- | --- |
| [Bewertungen und Musterprofile](../daten/katalog.json) | Für dieses Projekt mit KI-Unterstützung verfasste deutsche und englische Entwürfe, darunter gebräuchliche Zeugnisformeln. Zahl, Reihenfolge und Abstufung liegen im eigenen Modell. | Kein Bezug zu einer bestimmten Person. Keine arbeitsrechtliche oder sprachliche Abnahme. |
| [Rubriken und Prüfmerkmale](../daten/mit.json) | Extraktion ausgewählter Strukturangaben und kurzer Prüfsignale aus fünf MIT-Projekten. Der sechste Eintrag dokumentiert WorkMCP. | Keine fremden Zeugnisvorlagen, Interpretationstabellen, automatischen Noten oder Kündigungsgründe. |
| [Berufsklassifikation](../daten/esco.json) | Bearbeiteter Auszug aus ESCO v1.2.1 der Europäischen Kommission. Gemeinsame Konzeptkennungen verbinden Deutsch und Englisch. | Die ESCO-Wiederverwendungsbedingungen gelten separat. Die Angaben sind Vorschläge zur Auswahl und belegen keine Tätigkeit. |
| [WorkMCP](https://github.com/GodModeAI2025/WorkMCP/tree/84f463dbf72d61da1e6f80b5194d84e32f8e2a35) | Der festgelegte MIT-Stand stellt HTTP-Client, Versionierung, Such- und Berufsnormalisierung für den Neuaufbau bereit. | Keine personenbezogenen Anfragen, kein MCP-Server und keine Laufzeitverbindung aus der HTML-Datei. |

Die Verschlüsselung für den Austausch mit bestimmten Personen steckt in [src/schutz.js](../src/schutz.js). Das ist ein fertig gebündelter Baustein aus fünf Paketen von Paul Miller (noble und scure) und age-encryption von Filippo Valsorda. Der Build prüft seine SHA-256-Summe gegen [tools/datenstand.json](../tools/datenstand.json). Versionen und Lizenztexte stehen im Kopf der Datei und in den [Lizenzhinweisen](../THIRD_PARTY_NOTICES.md).

### MIT-Beiträge

| Projekt | Was in die Datenbasis einfließt |
| --- | --- |
| [akleemans/zeugnisanalyse](https://github.com/akleemans/zeugnisanalyse/tree/44cd533d00bb50e48626606e369a29c7781d833f) | 35 Rubriken aus der ersten Spalte, einschließlich nummerierter Untergruppen. „Loyalität“ bleibt als pauschale Zuschreibung außen vor. Keine Sätze aus der Praxis und keine Übernahme der umgekehrten Viererskala. |
| [verfriemelt-dot-org/arbeitszeugnisgenerator](https://github.com/verfriemelt-dot-org/arbeitszeugnisgenerator/tree/3b768272b349f8feaeda0b1ba75616e8bab86846) | 13 Themen mit Feldnamen aus der PHP-Konfiguration. Der Import liest Text und führt kein PHP aus. „Belastbarkeit“ führt in der Kriteriensuche zu „Arbeiten unter Zeitdruck“. |
| [purnama/recommendation-letter](https://github.com/purnama/recommendation-letter/tree/fc37af4ec46be5a9a760903c25af9619b30cc4e0) | 11 gemeinsame Bereichsschlüssel aus DE und EN, darunter Einleitung, Aufgaben, Bewertung und Abschluss. Abgleich der Sprachschlüssel ohne Einlesen fremder Sätze in den Produktkatalog. |
| [DACHDigitalwerk](https://github.com/DACHDigitalwerk/arbeitszeugnis-geheimcode-decoder-dach/tree/56183ec2c257af06eea45cfaa2332adfba5c3336) | Sieben kurze Wendungen für den Vergleich der deutschen Ergänzung mit der gewählten Stufe. Die externe Deutung der Wendungen und das Verfahren zur Notenvergabe werden nicht eingesetzt. |
| [haZiinstinct/DoZii](https://github.com/haZiinstinct/DoZii/tree/c6142ddba93ebdf39c8aea4b7e7d79a249f79f0f) | Fünf Zeitadverbien und sechs Verneinungen als Wortlisten. Eigene Kontextprüfung im Beurteilungstext. |
| [GodModeAI2025/WorkMCP](https://github.com/GodModeAI2025/WorkMCP/tree/84f463dbf72d61da1e6f80b5194d84e32f8e2a35) | Werkzeug zum Abrufen und Normalisieren der ESCO-Profile beim Aufbau der Datenbank. Die MIT-Lizenz dieses Werkzeugs umfasst keine pauschale Erlaubnis für angeschlossene Datenquellen. |

Die 59 Zuordnungen in `mit.json → topics` verbinden die Quellrubriken mit Kriterien oder Dokumentabschnitten. Mehrere Rubriken können auf dasselbe Kriterium zeigen. Bei optionalen Kriterien dienen die Begriffe als zusätzliche Suchwörter. `cues` enthält die kurzen deutschen Prüfsignale. Der englische Abgleich verwendet eigene Bewertungsformulierungen im Kontext der übertragenen Aufgaben. Ein Treffer ändert keine Note.

Die [ursprüngliche Recherche](MIT-QUELLEN.md) umfasst weitere Projekte. Klotzkette wurde nur für einen getrennten [Praxistest](PRAXISTEST.md) mit fiktiven Fällen betrachtet. Die Testakten sind kein Bestandteil der App. Ausgeschlossen sind unter anderem fremde Vorlagensammlungen, Inhalte mit abweichenden Nutzungsbeschränkungen, fremde Markenbilder, reale Zeugnisse, Stellenanzeigen, BERUFENET-Texte und O*NET-Inhalte. Die Publikation eines Projekts auf GitHub genügt als Rechtebeleg für fremde Daten nicht.

## ESCO v1.2.1

This publication uses the ESCO classification of the European Commission.

© European Union · [Original und Version](https://esco.ec.europa.eu/en/about-esco/what-esco) · [Spezifische Bedingungen, Abschnitt B](https://esco.ec.europa.eu/en/use-esco/download/privacy-statement) · [Öffentlicher Webdienst](https://esco.ec.europa.eu/en/use-esco/use-esco-services-api)

Die Europäische Kommission gestattet die Wiederverwendung der Klassifikation unter den genannten Bedingungen. Die bearbeitete Auswahl verwendet deutsche und englische Rollen, Suchbezeichnungen, zugeordnete Fähigkeiten und Wissensgebiete. Die Software der ESCO-API wird nicht mitgeliefert. Die Anwendung enthält keine EU-Logos. Die Nennung der Quelle bedeutet keine Prüfung oder Empfehlung durch die Kommission.

### Vom Abruf zur Auswahl

1. [tools/esco.py](../tools/esco.py) fragt über [WorkMCP](https://github.com/GodModeAI2025/WorkMCP/blob/84f463dbf72d61da1e6f80b5194d84e32f8e2a35/src/workmcp/sources/esco.py) den öffentlichen Pfad `https://ec.europa.eu/esco/api/search` ab. Verwendet wurden je Sprache 38 Seiten mit bis zu 80 Ergebnissen, `type=occupation`, `full=true`, `viewObsolete=false` und `selectedVersion=v1.2.1`.
2. Zugelassen sind veröffentlichte Berufe des ESCO-Berufsschemas. Die beiden Sprachfassungen müssen dieselben 3.039 Berufskennungen und übereinstimmende Codes liefern. Die Reihenfolge der Ergebnisse unterscheidet sich. Bei der Verknüpfung zählt die Kennung. Zusätzliche Benennungen werden nach Sprache getrennt und pro Sprache aus höchstens 25 WorkMCP-Einträgen übernommen. Sie dienen nur der Suche.
3. Die Anwendung unterscheidet `skill` und `knowledge`. Zuordnungen ohne verwertbaren Typ oder Text entfielen in jeder Sprache 59-mal. Diese Zahlen sind sprachbezogene Verknüpfungen, keine 118 unterschiedlichen Konzepte. Für alle übrigen Verknüpfungen stimmten Kennung, Typ und Zuordnungsart zwischen beiden Sprachen überein. Beschreibungen, Randnotizen und externe Klassifikationstexte sind nicht enthalten.
4. Von 10.323 verknüpften Fähigkeiten sind 142 durch [die redaktionellen Regeln](../tools/aufgaben.py) ausgeschlossen. Dazu gehören persönliche Eigenschaften, allgemeine Haltungen, Anweisungen in der zweiten Person und einzelne unklare Sachbegriffe. Dadurch entfallen 2.348 Verknüpfungen. Für jedes der 3.039 Profile bleibt mindestens eine Tätigkeit.
5. Die Ausgabe verwendet 10.181 Tätigkeits- und 3.147 Wissenspaare. Die 123.644 Verknüpfungen teilen sich in 89.260 Tätigkeits- und 34.384 Wissenszuordnungen. Mehrfach verwendete Begriffe werden einmal gespeichert. Die übernommene Textform ist in `duty` sichtbar. Das Englische nutzt Tätigkeitsformen auf `-ing`. Für ausgewählte Begriffe gibt es einzelsprachliche Korrekturen. Die deutschen Anfangsbuchstaben sind vereinheitlicht. Originalbezeichnungen bleiben nach Normalisierung für Suche und Vergleich erhalten.
6. Die Zuordnungen dienen der Orientierung. Eine ESCO-Bezeichnung kann weiter gefasst sein als die Stelle im Unternehmen. Im Dialog können beide Funktionsbezeichnungen vor der Übernahme geändert werden. Die App wählt keine Tätigkeit und kein Wissensgebiet vorab aus. Die Einordnung als typisch oder zusätzlich beschreibt das Berufsprofil. Sie ersetzt die Bestätigung durch die verantwortliche Person nicht.

Die Aufbereitung umfasst mechanische Prüfungen und redaktionelle Stichproben. Sie ist keine Einzelabnahme aller Übersetzungen. Insbesondere Artikel, Fachsprache, die deutsche Doppelform und den tatsächlichen Verantwortungsumfang vor der Weitergabe prüfen.

### Datenstruktur und Nachweise

- `roles[].id` ergibt mit `meta.prefix + "occupation/"` die vollständige ESCO-URI. `de` und `en` tragen die bevorzugten Titel, `aliasesDe` und `aliasesEn` die Suchbegriffe.
- `essential` und `optional` enthalten numerische Indizes in `skills` derselben Datei. Die Indizes können sich bei einem Neuaufbau ändern. Als dauerhafte Referenz dient `skills[].id` mit `meta.prefix + "skill/"`. Die Anwendung speichert im Entwurf die Kennungen und die bearbeiteten Texte.
- `skills[].de` und `skills[].en` sind die normalisierten ESCO-Bezeichnungen. Nur praktische Fähigkeiten erhalten zusätzlich `duty.de` und `duty.en`. Wissensgebiete werden bei einer Ausbildung getrennt in die erworbenen Kenntnisse eingefügt.
- `katalog.json` enthält eigene Sprachpaare mit `[Gegenwart/Vergangenheit]` und `~` für den gewählten Personenbezug. `alternative` ist eine zweite Formulierung zur gleichen Note. Der aktive Personenbezug wird unabhängig von der Schreibweise für Personengruppen gesetzt.
- [tools/datenstand.json](../tools/datenstand.json) enthält SHA-256-Prüfsummen für die zwei extern abgeleiteten Dateien und den Verschlüsselungsbaustein. [daten/mit.json](../daten/mit.json) dokumentiert außerdem Commits, Git-Blob-IDs, Verwendungszweck und Lizenztexte. Die in der App sichtbaren MIT-Texte enthalten die vollständigen Hinweise der geprüften Versionen. Vier kurze, gebräuchliche deutsche Beurteilungsformeln im Katalog sind auch in den Prüfsignalen enthalten. [Abgleich der Formulierungen](TESTS.md#herkunft-und-wiederholbarkeit)

### Quellen im fertigen Dokument

Automatisch übernommenes ESCO-Material erzeugt in jeder betroffenen Zeugnisfassung einen Publikationsvermerk mit Version, Herkunft und Bearbeitung. Er steht nach der Unterschrift. Das Anschreiben hat keinen Vermerk. Manuelle Änderungen können weiterhin Bearbeitungen sein, deshalb bleiben die Herkunftskennungen erhalten. Beim Ersetzen einer Funktion oder einer vollständigen Aufgabenliste über den Katalog werden deren Kennungen entsprechend ersetzt. Bei selbst gemerkten Profilen wird der Herkunftsvermerk vorsorglich für das ganze Profil übernommen.

Frei eingegebene Texte, manuell eingefügte ESCO-Auszüge und CSV-Inhalte kann die Anwendung nicht verlässlich einer Quelle zuordnen. In diesem Fall gibt es unter **Brief** einen manuellen ESCO-Vermerk. Er bleibt unabhängig von der automatischen Zuordnung aktiv. Beim verschlüsselten Sichern werden Quellenangaben auch für ausgeblendete Ausbildungsdaten und gemerkte Profile mit ESCO-Herkunft im verschlüsselten Teil bewahrt. Rechte an eigenen Ergänzungen sowie Anforderungen an das konkrete Zeugnis gesondert beurteilen. Für ausschließlich eigene Formulierungen und redaktionelle Musterprofile erscheint standardmäßig kein ESCO-Vermerk.

## Neuaufbau

### Ohne Netzwerk

Die ausgelieferte HTML-Datei ist bereits vollständig. Aus dem Projektstamm lassen sich der gebundene Datenstand, die Lizenztexte und das erzeugte Ergebnis mit Node.js 24 prüfen.

```sh
node tools/katalog.mjs
node --test tests/model.test.mjs
python3 -B tests/test_esco.py
```

Nach Änderungen an eigenen Quelldateien erzeugt `node tools/katalog.mjs --write` sowohl `index.html` als auch `THIRD_PARTY_NOTICES.md` neu. Ein abweichender externer Datenstand bricht den Build ab.

### Herkunft optional erneut prüfen

Diese Schritte gehören zur Pflege. Sie senden keine Entwürfe an GitHub oder die Europäische Kommission. Den Arbeitsordner für die Rohdaten außerhalb des Repositorys anlegen.

```sh
node tools/mit.mjs --github
node tools/textabgleich.mjs --github
node tools/audit.mjs --github
```

Die Programme prüfen die abgerufenen Dateien gegen die hinterlegten Git-Blob-IDs. Alternativ kann anstelle von `--github` ein Verzeichnis mit den nach Blob-ID benannten Originaldateien angegeben werden. Der MIT-Import lädt keine externen Anwendungen in die Browserdatei. Optional schreibt `node tools/mit.mjs --github --write` die ausgewählten Daten neu.

Für den ESCO-Abgleich werden ein sauberer Checkout von WorkMCP und Python ab 3.11 mit `httpx` benötigt. Der geprüfte Lauf nutzte Python 3.15.3 und httpx 0.28.1. Die Abfragen enthalten ausschließlich die festgelegten Filter der Klassifikation.

```sh
workdir="$(mktemp -d)"
git clone https://github.com/GodModeAI2025/WorkMCP.git "$workdir/WorkMCP"
git -C "$workdir/WorkMCP" switch --detach 84f463dbf72d61da1e6f80b5194d84e32f8e2a35
python3 -m venv "$workdir/venv"
"$workdir/venv/bin/python" -m pip install httpx==0.28.1
"$workdir/venv/bin/python" -B tools/esco.py "$workdir/WorkMCP" "$workdir/cache" --fetch
"$workdir/venv/bin/python" -B tools/esco.py "$workdir/WorkMCP" "$workdir/cache"
```

`--fetch` ergänzt nur fehlende Seiten. Ohne diese Option liest das Programm ausschließlich den lokalen Zwischenspeicher. Im Vergleichsmodus bleibt das Repository unverändert. Bei einem neuen Abruf einen frischen Zwischenspeicher verwenden. Die API kann innerhalb einer Version abweichende Ergebnisse liefern. Vor einer bewussten Aktualisierung Quelle, Bedingungen, geänderte Kennungen, Ausnahmen und Textqualität prüfen. Erst dann mit `--write --date JJJJ-MM-TT` den neuen Stand erzeugen, die Prüfsummen nach Prüfung aktualisieren, neu bauen und alle Tests ausführen. Rohantworten und personenbezogene Daten gehören nicht in dieses Repository.
