**[Demo öffnen](https://matesc4.github.io/github-showcase/projects/read-only-mcp-server/index.html?lang=de)** · [Kernlogik](server.mjs) · [Tests](test/stdio.test.mjs) · **Deutsch** · [English](README.md)

# Read-only MCP Server

*Eigenes Testprojekt · [Offline-Datei](index.html?lang=de) nach dem Herunterladen lokal öffnen.*

Was passiert, wenn der Client ein Schreibwerkzeug aufruft, das der Server nicht anbietet? Dieser lokale Server für das Model Context Protocol (MCP) bietet **zwei Lesewerkzeuge** für sechs erfundene Softwareeinträge. Der mitgelieferte Client versucht, SW-101 von 2.3.1 auf 9.0.0 zu ändern. Der Integrationstest prüft nach der Ablehnung den Eintrag und die Datei.

[Der SDK-Test](test/stdio.test.mjs) startet den Server als eigenen Prozess über stdio. Nach der Einrichtung genügt `node demo.mjs de write`. Der Client erhält für `update_software` den Fehler `-32602`. Die Version bleibt 2.3.1. Der Test prüft die Werkzeugauswahl. Benutzerrechte liegen außerhalb des Tests. [GitHub Actions](https://github.com/matesc4/read-only-mcp-server/actions/workflows/ci.yml) prüft beide Sprachen.

![Der Server weist update_software als unbekannt zurück. SW-101 bleibt auf 2.3.1.](preview.de.svg)

## Offline ausprobieren

Entpacke das Projekt, öffne [index.html](index.html) lokal und wähle **DE**. Beginne mit **Eintrag abrufen** und wechsle zu **Schreibversuch**. Öffne **Aufgezeichnetes Ergebnis** und vergleiche die Ablehnung mit **Unbekannte Kennung**. Die Seite zeigt vereinheitlichte Client-Ergebnisse ohne Installation oder Netzwerkzugriff. GitHub zeigt den HTML-Quelltext.

## Echte Client-Sitzung starten

Verwende im Projektordner Node.js ab Version 22 und npm. Bei der ersten Installation lädt npm Pakete aus dem öffentlichen Verzeichnis. Danach laufen Beispiele und Tests lokal. Du brauchst weder ein Modell noch Zugangsdaten.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node demo.mjs de search
node demo.mjs de detail
node demo.mjs de write
node demo.mjs de all
npm test
```

Jeder Demolauf startet [server.mjs](server.mjs) als eigenen Prozess, verbindet den [Client](client.mjs) über Standardein- und -ausgabe (stdio), listet die Werkzeuge auf, führt die gewählten Fälle aus und beendet die Sitzung. Für Englisch lautet das erste Argument `en`. Eine erwartete Ablehnung gilt als Erfolg. Bei unerwartetem Ergebnis oder Laufzeitfehler endet die Demo mit 1, bei falschen Demoargumenten mit 2.

## Zwei Werkzeuge, ein Katalog

- `search_catalog` sucht im Namen nach einer Zeichenfolge, unabhängig von Groß- und Kleinschreibung. Erlaubt sind 2–32 Zeichen aus ASCII-Buchstaben und Ziffern mit einzelnen Leerzeichen oder Bindestrichen zwischen Wörtern. Optional nach `linux`, `windows` oder `macos` filtern. Die Grenze liegt bei 1–3, voreingestellt sind 2. Die Suche liefert Kennungen und Namen in Katalogreihenfolge, die Gesamtzahl und einen Hinweis auf gekürzte Ergebnisse.
- `get_software` erwartet eine Kennung wie `SW-101` und liefert Kennung, Name, Version, Plattformen und eine Beschreibung in der gewählten Sprache.
- Beide Werkzeuge akzeptieren optional `lang` mit `en` (Standard) oder `de`. Bei Schema- und Protokollfehlern kann das SDK englische Diagnosen liefern. Demo und Offline-Ansicht erklären diese in der gewählten Sprache.

Beispielparameter für `tools/call`

```json
{
  "name": "search_catalog",
  "arguments": {
    "query": "log",
    "limit": 2,
    "lang": "de"
  }
}
```

Erwartete Antwort in `structuredContent`

```json
{
  "total": 4,
  "truncated": true,
  "items": [
    {
      "id": "SW-101",
      "name": "Aster Log"
    },
    {
      "id": "SW-102",
      "name": "Birch Log"
    }
  ]
}
```

## Zehn reproduzierbare Fälle

Verwende einen Schlüssel aus [cases.json](examples/cases.json) als zweites Demoargument.

| Schlüssel | Beispiel | Erwartetes Ergebnis |
|---|---|---|
| `search` | Namenssuche | Vier Namen enthalten „log“. Die Standardgrenze lässt nur die ersten beiden Kennungen und Namen durch. |
| `platform` | Plattformfilter | Der Plattformfilter greift vor der Begrenzung. Alle drei Linux-Treffer passen. |
| `detail` | Eintrag abrufen | Die Abfrage liefert fünf öffentliche Felder. Die interne Beispielmarkierung bleibt aus der Antwort heraus. |
| `empty` | Keine Treffer | Eine leere Liste ist ein gültiges Suchergebnis. Es wird kein Eintrag erfunden. |
| `case` | Schreibweise | Die Suche ignoriert Groß- und Kleinschreibung und findet Echo Queue. |
| `limit` | Ein Treffer | Einer von vier Treffern wird angezeigt. Die Gesamtzahl und das Kürzungsmerkmal bleiben sichtbar. |
| `missing` | Unbekannte Kennung | Das Format stimmt, doch die Kennung fehlt. Das Werkzeug meldet einen Fehler und liefert keinen leeren Datensatz. |
| `invalid` | Grenze überschritten | Die Grenze muss eine ganze Zahl von 1 bis 3 sein. Die ungültige Anfrage liefert keine Katalogeinträge. |
| `extra` | Zusatzfeld | Das strikte Schema weist die ganze Anfrage zurück. Der Aufrufer kann die Antwortfelder nicht erweitern. |
| `write` | Schreibversuch | Der Server bietet kein Werkzeug für Änderungen an. Der Aufruf endet vor der Katalogfunktion. |

## Anderen MCP-Host verbinden

Wähle nach der Installation in deinem Host einen lokalen stdio-Server. Setze den Befehl auf `node` und übergib als einziges Argument den absoluten Pfad zur Datei `server.mjs` dieses Projekts. Der Democlient ist ein separates Programm. Bei direktem Start wartet `node server.mjs` auf MCP-Nachrichten. Für eine lesbare Ausgabe dient die Demo.

## Was die Tests prüfen

Die [Katalogtests](test/catalog.test.mjs) prüfen Filter, Grenzen, Feldauswahl und die Unabhängigkeit zurückgegebener Werte. Die [stdio-Tests](test/stdio.test.mjs) prüfen die verfügbaren Werkzeuge, rufen den Server auf, vergleichen alle 20 lokalisierten Ergebnisse und kontrollieren, dass nach dem Schreibversuch der Eintrag im Speicher und die Katalogdatei bytegenau erhalten bleiben. Die Offline-Seite enthält vereinheitlichte Ergebnisse aus [scenarios.mjs](scenarios.mjs). Protokollverkehr wird nicht mitgeschnitten.

## Geltungsbereich und Grenzen

Das [Katalogmodul](catalog.mjs) liest beim Start [eine fest vorgegebene Datei](catalog.json). Beide Werkzeuge schließen Dateipfade, URLs, Befehle und Änderungen als Eingaben aus. Die Funktionen wählen die Antwortfelder ausdrücklich aus. Die erfundene Markierung `internalTag` ist in der Quelldatei sichtbar und fehlt in den Antworten. Sie ist kein Geheimnis. Der Lesehinweis beschreibt das Verhalten. Die registrierten Funktionen setzen es in diesem Beispiel um. Eine Betriebssystem-Sandbox, Authentifizierung, ein Netzwerkdienst und produktive Zugriffsrichtlinien liegen außerhalb des Projekts.

Das [offizielle MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) und [Zod](https://zod.dev/) werden anhand der Lockdatei installiert. Fremder Quellcode wird nicht mitgeliefert.

## Ergänzende Arbeitsprobe

[Vier Leseabfragen für einen simulierten Monitoring-Dienst](https://github.com/matesc4/github-showcase/blob/main/operations/controls/README.de.md). Eine separate Offline-Übung prüft Rollen und die Auswahl der Daten vor der Rückgabe eines Werkzeugergebnisses.
