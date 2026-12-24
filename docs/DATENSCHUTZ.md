# Datenschutz beim Zeugnisgenerator

**Privates, nicht kommerzielles Projekt** · Stand 22. Dezember 2026 · [Generator](https://godmodeai2025.github.io/Zeugnisgenerator/) · [Privacy in English](https://godmodeai2025.github.io/Zeugnisgenerator/#privacy) · [Impressum und Kontakt](https://godmodeai2025.github.io/MarkZimmermann/)

Du kannst dieses private Projekt kostenlos und ohne Anmeldung ausprobieren. **Verwende online bitte erfundene Angaben.** Mit **Offline-Datei herunterladen** erhältst du den Generator mit seinem fiktiven Beispiel. Deine aktuellen Eingaben gelangen nicht in diese HTML-Datei. Öffne sie für die Arbeit mit persönlichen Daten lokal auf einem geeigneten Gerät.

Der Generator verarbeitet den Entwurf in deinem Browser. Er sendet weder Zeugnisdaten noch Dateien oder Passwörter an die für das Projekt verantwortliche Person, an GitHub, WorkMCP, die Europäische Kommission oder einen KI-Dienst.

## Wer ist zuständig?

Für die öffentliche Website dieses privaten Projekts ist die im [Impressum](https://godmodeai2025.github.io/MarkZimmermann/) genannte Person verantwortlich. Dort findest du den Namen, die Anschrift und den Kontakt für Datenschutzanfragen. Für Personaldaten, die du selbst verarbeitest, bleibt die jeweils zuständige Stelle verantwortlich.

## Website, Download und Links

GitHub Pages stellt die HTML-Datei bereit. Bei Seitenaufruf und Download können GitHub technische Angaben wie IP-Adresse, Zeitpunkt, angeforderte URL und Browserinformationen erreichen. GitHub [protokolliert und speichert IP-Adressen zu Sicherheitszwecken](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection), auch ohne Anmeldung. Die technische Verbindung ist für die Auslieferung erforderlich. Die anschließend lokal geöffnete Datei funktioniert ohne Netzwerk.

Die verantwortliche Person hat ein berechtigtes Interesse daran, die Projektseite zuverlässig bereitzustellen und vor Missbrauch zu schützen (Art. 6 Abs. 1 Buchst. f [DSGVO](https://eur-lex.europa.eu/eli/reg/2016/679/oj/deu)). Das Projekt führt kein eigenes Zugriffsprotokoll. Die Anwendung setzt keine Cookies, betreibt keine Reichweitenmessung, lädt keine externen Schriften und bindet keine Werbe- oder Analysedienste ein. Sie speichert Formulareingaben weder im Link noch in einer Browserdatenbank. Browser und Erweiterungen können eigene Funktionen wie Synchronisierung oder Sitzungswiederherstellung nutzen.

GitHub beschreibt seine eigene Datenverarbeitung, die zuständige Gesellschaft, Empfänger, Speicherfristen und Kontaktmöglichkeiten in der [Datenschutzerklärung](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). GitHub verarbeitet Daten auch außerhalb des Europäischen Wirtschaftsraums, unter anderem in den USA. Einzelheiten zu Garantien wie Standardvertragsklauseln und zum EU-US Data Privacy Framework stehen dort im Abschnitt zu internationalen Übermittlungen. Die Aufbewahrung richtet sich laut GitHub nach Zweck und gesetzlichen Pflichten. Eine feste Dauer für die genannten IP-Protokolle ist in der Pages-Beschreibung nicht angegeben.

Externe Verweise, etwa zum Impressum oder zu den Quellen, öffnen die jeweilige Seite. Dabei erhält der Zielanbieter die üblichen Verbindungsdaten. Der Generator setzt für diese Links `no-referrer`. Auf den Zielseiten gelten die dortigen Hinweise.

## Wo bleiben welche Daten?

| Schritt | Verarbeitung und Aufbewahrung |
| --- | --- |
| Bearbeiten | Name, Beschäftigungsdaten, Stationen, Aufgaben, manuell vergebene Noten, Textzusätze, Logo und Briefangaben liegen im Arbeitsspeicher des Tabs. Ein festes Regelwerk baut die Vorschau auf und zeigt Hinweise. Es trifft keine Personalentscheidungen. Die App legt keine automatische Sicherung an. |
| CSV auswählen | Der Browser liest die gewählte Datei vollständig für die Auswahl. Nur die unterstützten Felder der gewählten Zeile gelangen in den Entwurf. Die App verwirft die Auswahlliste beim Schließen des Dialogs. Vorher auf benötigte Felder und Zeilen beschränken. Die Quelldatei bleibt bestehen. |
| Offline-Datei herunterladen | Es wird die veröffentlichte HTML-Datei abgerufen. Der Download ist keine Sicherung der Bearbeitung. |
| Entwurf sichern | Nur auf Anforderung entsteht eine [passwortverschlüsselte](TESTS.md#grenzen) `.zgn`-Datei. Sie enthält auch ausgeblendete Felder, Sprachfassungen, Bewertungen, eigene Profile, Quellenkennungen, gegebenenfalls den ESCO-Vermerk, Logo und erzeugten Wortlaut. Kein Zugangskonto, keine Passwortwiederherstellung. |
| Mit bestimmten Personen austauschen | Nur auf Anforderung entstehen eine passwortgeschützte geheime Schlüsseldatei (`.age`), eine öffentliche Datei (`.txt`) und verschlüsselte Entwürfe (`.age`). Ein solcher Entwurf enthält dieselben Angaben wie die `.zgn`-Datei, dazu den öffentlichen Schlüssel des Absenders, die der Empfänger und den Zeitpunkt der Unterschrift. Alle Empfänger können alles davon lesen. Hast du vorher einen unterschriebenen Entwurf übernommen, steht auch dessen SHA-256-Prüfsumme darin, selbst wenn du seitdem alle Angaben ersetzt hast. Wer den früheren Entwurf kennt oder errät, erkennt ihn daran als Vorlage. **Neu** oder **Datei → Arbeitsdaten leeren** entfernt die Prüfsumme. Schlüssel und geladene Dateien liegen nur im Arbeitsspeicher, solange der Dialog offen ist. Es gibt keine Kontaktliste und keine Wiederherstellung. |
| Word, PDF und Druck | Der Generator verschlüsselt diese Ausgaben nicht. Entwurf und Word enthalten das gewählte Logo im Original, gegebenenfalls mit privaten Bildmetadaten. Vorher bereinigen. Druckdienst, PDF-Programm, Dateisynchronisierung und Sicherungen können weitere Kopien anlegen. |
| Arbeitsdaten leeren | **Datei → Arbeitsdaten leeren** verwirft den bearbeiteten Zustand und die gemerkten Profile im Tab. Das ist keine sichere Löschung von Arbeitsspeicher, Browserwiederherstellung, externen Dateien, Druckaufträgen oder Sicherungen. Diese müssen separat verwaltet und bei Bedarf gelöscht werden. |

## Kontakt und Rechte

Bei Kontakt über das [Impressum](https://godmodeai2025.github.io/MarkZimmermann/) werden Absenderangaben und Nachrichteninhalt zur Bearbeitung der Anfrage verwendet. Für allgemeine Anfragen ist das berechtigte Interesse an der Beantwortung maßgeblich (Art. 6 Abs. 1 Buchst. f DSGVO), für die Erfüllung gesetzlicher Pflichten Art. 6 Abs. 1 Buchst. c DSGVO. Maßgeblich für die Aufbewahrung sind die Dauer der Bearbeitung und gegebenenfalls gesetzliche Nachweis- und Aufbewahrungspflichten. Bitte **keine Zeugnisse, Personaldaten, Passwörter oder echten Beispieldateien** versenden oder in öffentlichen GitHub-Beiträgen veröffentlichen.

Unter den gesetzlichen Voraussetzungen bestehen Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit (Art. 15 bis 20 DSGVO). Beschwerden können an eine Datenschutzaufsichtsbehörde gerichtet werden (Art. 77 DSGVO). Bei eigenen Verarbeitungsvorgängen von GitHub sind die [Kontaktwege von GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) verfügbar.

**Widerspruchsrecht.** Bei einer Verarbeitung aufgrund berechtigter Interessen kannst du aus Gründen, die sich aus deiner besonderen Situation ergeben, jederzeit beim jeweils Verantwortlichen widersprechen (Art. 21 DSGVO).

## Vor einem Einsatz mit echten Daten

Berechtigung, Rechtsgrundlage, Informationspflichten, Datenminimierung, zugelassene Geräte, Zugriffsrechte, Speicherort und Löschfristen vorab klären. Bei Beschäftigtendaten in Deutschland kommen je nach Fall die [DSGVO](https://eur-lex.europa.eu/eli/reg/2016/679/oj/deu) und [§ 26 BDSG](https://www.gesetze-im-internet.de/bdsg_2018/__26.html) in Betracht. Der private Projektzweck erteilt keine Freigabe zur Verarbeitung von Personaldaten. Die App steuert keine Rollen oder Fristen.

[Quellen und Lizenzen](../THIRD_PARTY_NOTICES.md) · [Hinweise zum Projekt](NUTZUNG.md) · [Technische Prüfungen](TESTS.md)
