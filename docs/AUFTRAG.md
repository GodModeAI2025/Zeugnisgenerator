# Funktionsumfang des Zeugnisgenerators

**Privates, nicht kommerzielles Projekt** · [Datenschutz](DATENSCHUTZ.md) · [Hinweise zum Projekt](NUTZUNG.md)

## Arbeitsablauf

Du kannst mit dem fiktiven Beispiel beginnen, eigene Angaben eintragen oder eine Zeile aus einer lokalen CSV-Datei wählen. Du legst die Stationen an, wählst belegbare Aufgaben aus und entscheidest selbst über die Bewertung. Der Generator zeigt den Entwurf in der Vorschau. Prüfe Inhalt, Aufbau und Ausgabedatei vor der Weitergabe.

Dieses Dokument beschreibt den **Sollumfang**. Die Umsetzung und die Grenzen der jeweiligen Version stehen in der [Projektübersicht](../README.md).

## Was die Browseranwendung leisten soll

| Bereich | Abnahmekriterium |
| --- | --- |
| Arten | Zwischen-, End- und Ausbildungszeugnis sowie weitere Varianten sind wählbar. Ein einfaches Zeugnis enthält keine Leistungs- oder Verhaltensbewertung. Im Zwischenzeugnis erscheint kein Austritt. |
| Daten | Eingabe und CSV-Auswahl sind lokal möglich. Zeilenumbrüche, Anführungszeichen und Umlaute bleiben lesbar. Ein Personenwechsel darf die Bewertung der vorigen Person nicht übernehmen. |
| Werdegang | Mehrere Stationen, Ausbildung und Funktionswechsel sind mit Daten und Tätigkeiten editierbar. Der Entwurf macht die Reihenfolge nachvollziehbar. |
| Tätigkeiten | Eigene Berufsbilder ergänzen die Bibliothek. Aufgaben lassen sich einzeln übernehmen, ändern und entfernen. Eine Stellenbezeichnung allein beweist keine Tätigkeit. |
| Beurteilung | Noten sind je Kriterium wählbar. Ein Gesamturteil setzt eine bewusste Auswahl voraus. Führungsleistung erscheint nur bei ausgewiesener Führungsverantwortung. |
| Sprache | Eigener Katalog mit verknüpften Sätzen auf Deutsch, Englisch oder in beiden Fassungen. Die ausgewählte Person wird unabhängig von der Schreibweise für Personengruppen angesprochen. Für Gruppen sind ohne Genderung, einfache Paarform, Stern, neutrale Form und Doppelpunkt vorgesehen. |
| Prüfung | Der Generator markiert zum Beispiel widersprüchliche Daten, offene Platzhalter, auffällige Formulierungen und Abweichungen zwischen Einzel- und Gesamturteil. Hinweise sind nachvollziehbar und enthalten keine Unterstellungen. |
| Brief und Ausgabe | Briefkopf, Logo, Fußzeile, optionales Anschreiben und Unterschrift werden in Vorschau und Export berücksichtigt. Word bleibt bearbeitbar. PDF lässt sich lokal erstellen. |
| Austausch | Freiwillig lässt sich ein Entwurf für ausgewählte Personen verschlüsseln und unterschreiben. Die Antwort geht auf demselben Weg zurück. Vor der Verwendung einer öffentlichen Datei steht der Vergleich des Fingerabdrucks. Schlüssel und Kontakte bleiben außerhalb des Browsers. |
| Datenlebenszyklus | Kein notwendiger Dienst im Netz. Lokale Entwürfe nur verschlüsselt dauerhaft ablegen. Bearbeitungsdaten gezielt entfernen. Aufbewahrungsfristen und die Löschung externer Dateien sind organisatorisch zu regeln. |

## Fachliche Abgrenzung

- [§ 109 GewO](https://www.gesetze-im-internet.de/gewo/__109.html) unterscheidet Angaben zu Tätigkeit und Dauer von der zusätzlichen Beurteilung. Die Formulierung muss klar sein. Eine Software kann die Wahrheit und die Wirkung des konkreten Gesamttexts nicht bescheinigen.
- Für Ausbildung berücksichtigt das Datenmodell zusätzlich Ziel, vermittelte Fertigkeiten, Kenntnisse und Fähigkeiten nach [§ 16 BBiG](https://www.gesetze-im-internet.de/bbig_2005/__16.html).
- Die Zufriedenheitsskala ist eine sprachliche Orientierung. Das [BAG-Urteil vom 18. November 2014, 9 AZR 584/13](https://www.bundesarbeitsgericht.de/entscheidung/9-azr-584-13/) behandelt die Bewertung im Einzelfall. Der Generator verwendet zur Orientierung fünf Stufen. Aus einzelnen Wörtern folgt keine verbindliche Note.
- Für automatisierte Formulierungsvorschläge sind eigene Texte mit dokumentierter Prüfung vorgesehen. [Externe Datenkandidaten](MIT-QUELLEN.md) sind getrennt zu bewerten. Exportierte Entwürfe benötigen Kontrolle und gegebenenfalls eine separate Unterzeichnung.

## Grenzen des privaten Projekts

Der Entwurf bleibt in deinem Browser. Das Werkzeug ist an kein Personalsystem angeschlossen und bietet keine gleichzeitige Bearbeitung, automatische Freigabe oder Übermittlung an einen KI-Dienst. Die Unterschrift beim [Austausch mit bestimmten Personen](NUTZUNG.md#mit-bestimmten-personen-austauschen) sichert nur die Entwurfsdatei. Sie ist keine qualifizierte elektronische Signatur und ersetzt keine Unterschrift unter dem Zeugnis.
