# Funktionsumfang des Zeugnisgenerators

Privates, nicht kommerzielles Projekt. [Datenschutz](DATENSCHUTZ.md) · [Nutzung und Quellen](NUTZUNG.md)

## Arbeitsablauf

Eine Person in HR erfasst das Beschäftigungsverhältnis manuell oder wählt einen Datensatz aus einer lokalen CSV-Datei. Sie dokumentiert die Stationen, wählt belegbare Aufgaben und trifft die Bewertung selbst. Der Generator setzt daraus einen Entwurf zusammen. Änderungen werden in der Vorschau sichtbar. Vor der Weitergabe prüft HR Inhalt, Aufbau und Ausgabedatei.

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
| Datenlebenszyklus | Kein notwendiger Dienst im Netz. Lokale Entwürfe nur verschlüsselt dauerhaft ablegen. Bearbeitungsdaten gezielt entfernen. Aufbewahrungsfristen und die Löschung externer Dateien sind organisatorisch zu regeln. |

## Fachliche Abgrenzung

- [§ 109 GewO](https://www.gesetze-im-internet.de/gewo/__109.html) unterscheidet Angaben zu Tätigkeit und Dauer von der zusätzlichen Beurteilung. Die Formulierung muss klar sein. Eine Software kann die Wahrheit und die Wirkung des konkreten Gesamttexts nicht bescheinigen.
- Für Ausbildung berücksichtigt das Datenmodell zusätzlich Ziel, vermittelte Fertigkeiten, Kenntnisse und Fähigkeiten nach [§ 16 BBiG](https://www.gesetze-im-internet.de/bbig_2005/__16.html).
- Die Zufriedenheitsskala ist eine sprachliche Orientierung. Das [BAG-Urteil vom 18. November 2014, 9 AZR 584/13](https://www.bundesarbeitsgericht.de/entscheidung/9-azr-584-13/) behandelt die Bewertung im Einzelfall. Ein festes Fünferschema ist eine Produktentscheidung. Aus einzelnen Wörtern folgt keine verbindliche Note.
- Für automatisierte Formulierungsvorschläge sind eigene Texte mit dokumentierter Prüfung vorgesehen. [Externe Datenkandidaten](MIT-QUELLEN.md) sind getrennt zu bewerten. Exportierte Entwürfe benötigen Kontrolle und gegebenenfalls eine separate Unterzeichnung.

## Später oder außerhalb des Browserkerns

Eine Dateiübergabe, eine optionale gemeinsame Sitzung und ein lokaler Änderungsverlauf sind mögliche Erweiterungen. Direkte HR-Systemanbindungen, verbindliche Prozessstatus, SSO, Rechteverwaltung, automatische Erinnerungen, elektronische Unterschriften und externe KI-Dienste sind nicht Teil des Browserkerns.
