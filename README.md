# Zeugnisgenerator

**Arbeitszeugnisse im Browser entwerfen.** Personalverantwortliche erfassen Stationen und Tätigkeiten, beurteilen die Leistung und prüfen den Wortlaut auf Deutsch und Englisch. Das Projekt orientiert sich am lokalen Einstieg über eine HTML-Datei in [Echo](https://github.com/GodModeAI2025/Echo).

[Auftrag und Abnahmekriterien](docs/AUFTRAG.md) · [MIT-Projekte und Datenquellen](docs/MIT-QUELLEN.md) · [Geprüfte Bestände](docs/bestand.json) · [Praxistest mit 25 fiktiven Zeugnissen](docs/PRAXISTEST.md)

## Fachliche Grundlage

Für das Datenmodell sind [95 deutsch-englische Variantenpaare](docs/MIT-QUELLEN.md#die-fünf-datenquellen-im-vergleich) besonders interessant. Die geprüften Quellen haben teils widersprüchliche Skalen, doppelte Inhalte und eigene Lizenzbedingungen für Daten. Wir trennen die Recherche vom Katalog, der tatsächlich in Entwürfe einfließt.

Die Ergebnisse lassen sich mit `node tools/audit.mjs --github` nachzählen. Dieser optionale Rechercheschritt greift auf öffentliche, versionsgebundene GitHub-Dateien zu.

## Umgang mit Daten

Keine Personalunterlagen oder realen Exporte in Git einchecken. Für Tests nur erfundene Beispiele verwenden. Vor echtem Einsatz müssen Wortlaut, Zweck und Umgang mit den Daten separat geprüft werden. Der Generator ist ein Entwurfswerkzeug ohne verbindliche Freigabe und Signatur.
