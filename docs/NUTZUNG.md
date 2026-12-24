# Hinweise zum Zeugnisgenerator

**Privates, nicht kommerzielles Projekt von GodModeAI2025.** Du kannst den [Generator](https://godmodeai2025.github.io/Zeugnisgenerator/) kostenlos und ohne Anmeldung ausprobieren. Das Beispiel zeigt, wie aus Tätigkeiten und selbst gewählten Bewertungen ein Arbeitszeugnis auf Deutsch oder Englisch entsteht.

[Datenschutz](DATENSCHUTZ.md) · [Quellen und vollständige Lizenztexte](../THIRD_PARTY_NOTICES.md) · [Impressum und Kontakt](https://godmodeai2025.github.io/MarkZimmermann/)

## Mit dem Beispiel beginnen

- Teste die Website mit fiktiven Angaben. Ändere zum Beispiel die Aufgaben oder die Bewertung und vergleiche die beiden Sprachfassungen in der Vorschau.
- **Offline-Datei herunterladen** speichert den Generator mit dem fiktiven Beispiel. Deinen eigenen Entwurf kannst du unter **Datei → Entwurf verschlüsselt sichern** separat speichern.
- Verwende persönliche Angaben, eigene Texte und Logos nur, wenn du dazu berechtigt bist. Öffne dafür die heruntergeladene HTML-Datei lokal. Bitte veröffentliche keine Zeugnisse oder Personaldaten auf GitHub.
- Prüfe vor der Weitergabe alle Angaben, Bewertungen, Übersetzungen und die Unterschrift. Das Werkzeug erstellt einen Entwurf. Die Entscheidung über Inhalt und Bewertung liegt bei dir.

## Mit bestimmten Personen austauschen

Der Austausch ist freiwillig. Ohne ihn arbeitet der Generator wie bisher, und passwortgeschützte `.zgn`-Dateien bleiben unverändert nutzbar. Sie tragen keine Unterschrift. Du findest alles unter **Datei → Mit bestimmten Personen austauschen**.

**Schlüssel weg heißt Entwurf weg.** Fehlt die Schlüsseldatei oder ihr Passwort, öffnet niemand mehr die dafür verschlüsselten Entwürfe. Der Browser speichert weder Schlüssel noch Kontakte. Lege die geheime Datei an einen sicheren Ort und mache eine Kopie.

1. **Schlüsseldatei anlegen.** Jede Person macht das einmal und wählt ein eigenes Passwort. Es entstehen `Schluessel-geheim-….age` zum Behalten und `Schluessel-oeffentlich-….txt` zum Weitergeben. Den angezeigten Fingerabdruck nennst du den anderen am Telefon oder persönlich, nicht in derselben Nachricht wie die Datei. Brauchst du ihn oder die öffentliche Datei später noch einmal, wähle im selben Menü **Fingerabdruck und öffentliche Datei abrufen**. Dafür genügen die geheime Datei und ihr Passwort.
2. **Entwurf verschlüsseln und unterschreiben.** Lade die öffentliche Datei jeder Person, die lesen darf. Vergleiche den Fingerabdruck und setze den Haken. Er reagiert erst nach einer halben Sekunde, damit ein Doppeltipp nichts bestätigt. Danach wählst du deine geheime Schlüsseldatei und gibst ihr Passwort ein. Dein eigener Schlüssel ist als weiterer Empfänger vorausgewählt. Nimmst du den Haken weg, kannst du die Datei selbst nicht mehr öffnen.
3. **Unterschriebenen Entwurf öffnen.** Wähle die Datei `Entwurf-….age` und deine Schlüsseldatei. Vor der Übernahme siehst du den Fingerabdruck des Absenders. Lädst du die öffentliche Datei der Person, von der du den Entwurf erwartest, sagt die App, ob beide übereinstimmen. Bei einer Abweichung lässt sich der Entwurf nicht übernehmen. Name und Unternehmen aus dem Entwurf stehen in einem Rahmen. Was darin steht, hat der Absender geschrieben und nicht die App. Nach der Übernahme stehen auch die darin gemerkten Berufsbilder in der Auswahl im Rahmen. Sicherst du den Entwurf als `.zgn` und öffnest ihn später wieder, fehlt der Rahmen. Als Quelle steht dort dann „Eigener Entwurf“, auch wenn der Text vom Absender stammt. Erzeugt die App aus den Eingaben einen anderen Wortlaut als den unterschriebenen, steht das im Ergebnis, und sie fragt vor der Übernahme nach.
4. **Antworten.** Ändere den Entwurf und wiederhole Schritt 2 mit der öffentlichen Datei des Absenders. Beim Öffnen steht dabei, ob die Antwort zu dem Entwurf gehört, der gerade geöffnet ist. Eine Kommentarfunktion gibt es nicht. Hast du den empfangenen Entwurf zwischendurch als `.zgn` gesichert, geht dieser Bezug verloren. Die App schreibt dann, dass er sich nicht feststellen lässt. Für den Bezug steht im Entwurf die Prüfsumme des zuvor übernommenen. Klicke deshalb auf **Neu**, bevor du ein Zeugnis für eine andere Person beginnst.

Alle Beteiligten brauchen eine Fassung mit diesem Menüpunkt. Ältere Offline-Dateien öffnen `.age`-Entwürfe nicht und melden, die Datei sei beschädigt oder das Passwort falsch. `.zgn`-Dateien gehen in beiden Fassungen auf.

Die Unterschrift ist keine qualifizierte elektronische Signatur. Sie belegt, dass jemand mit diesem Schlüssel genau diesen Inhalt für genau diese Empfänger unterschrieben hat. Zu welcher Person der Schlüssel gehört, zeigt nur der verglichene Fingerabdruck. Der Zeitpunkt stammt von der Uhr des Absenders.

Wer den Entwurf öffnet, liest alle Felder, auch ausgeblendete Sprachfassungen und Bewertungen. Außerdem sieht er die öffentlichen Schlüssel der übrigen Empfänger. Nach dem Öffnen kann er den Inhalt unverschlüsselt weitergeben.

Fehlt der Seite Web Crypto, etwa bei einem Aufruf über `http://`, steht der Austausch nicht zur Verfügung. Die lokal geöffnete Offline-Datei funktioniert.

## Woher kommen die Vorschläge?

Die [Bewertungen und Musteraufgaben](../daten/katalog.json) wurden für dieses private Projekt mit KI-Unterstützung formuliert. Der Generator selbst arbeitet mit festen Textbausteinen und Regeln. Er ruft keinen KI-Dienst auf und vergibt keine Noten.

Fünf [MIT-Projekte](../THIRD_PARTY_NOTICES.md#mit) haben Rubriken, Suchbegriffe und kurze Prüfhilfen beigetragen. Vier gebräuchliche deutsche Zufriedenheitsformeln aus dem Gesamturteil, Wortlaut A der Stufen 1 bis 4, kommen auch in der Prüfliste vor. Die [Testbeschreibung](TESTS.md#herkunft-und-wiederholbarkeit) erklärt den Vergleich. Die vollständigen Lizenztexte sind auch offline unter **Quellen & Lizenzen** verfügbar. Für jeden Bestandteil gelten seine eigenen Bedingungen.

Mit WorkMCP wurden öffentliche Berufsdaten der Europäischen Kommission für den [zweisprachigen Katalog](DATENBASIS.md) abgerufen. Die Auswahl wurde nach ESCO-Kennungen zusammengeführt, gefiltert und sprachlich bearbeitet. Wähle nur Tätigkeiten aus, die tatsächlich ausgeübt wurden.

## Wann erscheint ein Quellenhinweis im Zeugnis?

Bei der Übernahme eines ESCO-Berufs, einer Tätigkeit oder eines Wissensgebiets fügt der Generator den Quellen- und Bearbeitungshinweis automatisch in die jeweilige Zeugnisfassung ein. Er steht nach der Unterschrift in der Vorschau, in Word und im Druck oder PDF. Bitte behalte ihn bei, wenn du das Dokument weiterbearbeitest.

Wenn du ESCO-Inhalte selbst einfügst, etwa aus einer CSV-Datei, aktiviere unter **Brief** die manuelle Quellenangabe. Sie bleibt auch dann aktiv, wenn du die automatisch zugeordneten Angaben später ersetzt. Der verschlüsselte Entwurf bewahrt die Herkunft auch für gemerkte Profile und ausgeblendete Ausbildungsfelder.

This publication uses the ESCO classification of the European Commission.

© European Union · ESCO v1.2.1 · Bearbeiteter Auszug / Adapted selection · [Quelle](https://esco.ec.europa.eu/) · [Bedingungen, Abschnitt B](https://esco.ec.europa.eu/en/use-esco/download/privacy-statement)

Die Quellenangabe bedeutet keine Prüfung oder Empfehlung durch die Europäische Kommission.
