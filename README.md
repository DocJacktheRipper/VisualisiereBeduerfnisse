# VisBed

Werkzeug zur Selbstreflexion: Zu einem Problem erscheinen mögliche Gründe und Bedürfnisse als Bubbles. Man bestätigt, verwirft und gewichtet sie selbst. Keine Diagnose, kein Ersatz für Beratung oder Therapie.

Stand: Demo ohne KI, nichts wird gespeichert. Ideen und Quellen: [IDEEN.md](IDEEN.md), [QUELLEN.md](QUELLEN.md).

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

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/core/` | Datenmodell und Logik ohne Oberfläche: Sitzung, Gewichtung, Auswertung, Anordnung der Karte, Bedürfnisse, Gefühle |
| `src/providers/` | Woher die Vermutungen kommen. `demo.ts` nutzt vorbereitete Beispiele; eine KI kommt als weiterer Provider dazu (Schnittstelle in `types.ts`) |
| `src/ui/` | Svelte-Komponenten |
| `tests/` | Tests für `core` und die Demo |

Eine Sitzung ist reines JSON und lässt sich später ohne Umbau speichern oder exportieren.

## Technik

Svelte 5 und TypeScript mit Vite. Svelte übersetzt die Oberfläche beim Bauen in schlankes JavaScript, die ganze App wiegt etwa 31 kB (gzip). Rust/WebAssembly bringt hier keinen Vorteil, weil nur ein Dutzend Bubbles berechnet werden. Rust wäre später eine Option als App-Hülle (Tauri).
