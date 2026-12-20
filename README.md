# VisBed

Werkzeug zur Selbstreflexion: Zu einem Problem erscheinen mögliche Gründe und Bedürfnisse als Bubbles. Man bestätigt, verwirft und gewichtet sie selbst. Keine Diagnose, kein Ersatz für Beratung oder Therapie.

Stand: Demo mit vorbereiteten Beispielen oder mit Mistral AI (eigener API-Schlüssel). Gespeichert wird nur auf Wunsch in der Auswertung, im Browser (localStorage). Ideen und Quellen: [IDEEN.md](IDEEN.md), [QUELLEN.md](QUELLEN.md).

## Starten

Benötigt Node.js 22.12 oder neuer.

```sh
npm install
npm run dev      # Entwicklungsserver, Adresse steht in der Ausgabe
npm test         # Tests der Kernlogik
npm run check    # Typprüfung
npm run build    # fertige Web-App nach dist/
```

`dist/` sind reine statische Dateien und laufen auf jedem Webspace.

## Mistral anbinden

Zwei Wege:

1. **In der App:** „Einstellungen“ → Mistral AI → eigenen Schlüssel eintragen. Der Browser spricht direkt mit Mistral (EU-Rechenzentrum voreingestellt). Der Schlüssel wird nur gespeichert, wenn man „merken“ ankreuzt.
2. **Beim Entwickeln:** `.env.example` nach `.env` kopieren und `MISTRAL_API_KEY` eintragen, dann `npm run dev` neu starten. Der Entwicklungsserver reicht Anfragen unter `/api/mistral/…` mit dem Schlüssel weiter; er gelangt nie in den Browser oder in den Build. Ohne gespeicherte Einstellungen startet die App dann direkt mit KI.

`.env` ist in `.gitignore` und wird nicht committet. Achtung: Mit `npm run dev -- --host` wäre der Durchgang samt Schlüssel im ganzen Netzwerk erreichbar.

Standardmodell ist `mistral-small-latest`, änderbar in den Einstellungen. Der fertige Build erlaubt per Content-Security-Policy nur Verbindungen zu sich selbst und zu Mistral.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/core/` | Datenmodell und Logik ohne Oberfläche: Sitzung, Gewichtung, Auswertung, Anordnung der Karte, Bedürfnisse, Gefühle |
| `src/providers/` | Woher die Vermutungen kommen: `demo.ts` (vorbereitete Beispiele), `mistral/` (Prompts, API, Streaming). Weitere Anbieter implementieren die Schnittstelle in `types.ts` |
| `src/ui/` | Svelte-Komponenten |
| `tests/` | Tests für Kernlogik, Demo, Prompts und Streaming |
| `dev-proxy.ts` | Schlüssel-Durchgang für den Entwicklungsserver |

Eine Sitzung ist reines JSON und lässt sich später ohne Umbau speichern oder exportieren.

## Technik

Svelte 5 und TypeScript mit Vite. Svelte übersetzt die Oberfläche beim Bauen in schlankes JavaScript, die ganze App wiegt etwa 31 kB (gzip). Rust/WebAssembly bringt hier keinen Vorteil, weil nur ein Dutzend Bubbles berechnet werden. Rust wäre später eine Option als App-Hülle (Tauri).
