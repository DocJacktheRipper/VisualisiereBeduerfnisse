# VisBed

> **Mit KI erstellt:** Code, Tests und Dokumentation dieses Repositorys sind mit Hilfe von KI entstanden, mit [Claude Code](https://claude.com/claude-code) (Anthropic). Idee, Konzept und Anforderungen stammen vom Projektautor, der die Ergebnisse geprüft und getestet hat. Commits mit KI-Beteiligung tragen die Zeile `Co-Authored-By: Claude`. Mehr dazu unter [Entstehung](#entstehung).

Werkzeug zur Selbstreflexion: Zu einem Problem erscheinen mögliche Gründe und Bedürfnisse als Bubbles. Man bestätigt, verwirft und gewichtet sie selbst. Keine Diagnose, kein Ersatz für Beratung oder Therapie.

Stand: Demo mit vorbereiteten Beispielen oder mit Mistral AI (eigener API-Schlüssel). Gespeichert wird nur auf Wunsch in der Auswertung, im Browser (localStorage). Ideen und Quellen: [IDEEN.md](IDEEN.md), [QUELLEN.md](QUELLEN.md).

![Demo: Problem wählen, Bubbles gewichten, Auswertung ansehen](docs/demo.gif)

*Demo-Modus: Ein Beispielproblem wählen, Vermutungen antippen, gewichten und bestätigen oder verwerfen, dann auswerten.*

## Starten

Benötigt Node.js 22.12 oder neuer, für die Android-App (Capacitor) Node.js 24.

```sh
npm install
npm run dev      # Entwicklungsserver, Adresse steht in der Ausgabe
npm test         # Tests der Kernlogik
npm run check    # Typprüfung
npm run build    # fertige Web-App nach dist/
```

`dist/` sind reine statische Dateien und laufen auf jedem Webspace.


## Android-App

Die App ist dieselbe Web-App, verpackt mit [Capacitor](https://capacitorjs.com) (Ordner `android/`).

**Einmalig einrichten** (ohne Root, alles unter `~/Android`):

- Java 21 (z. B. Eclipse Temurin) nach `~/Android/jdk`
- Android Command-line Tools nach `~/Android/Sdk/cmdline-tools/latest`, dann
  `sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0"`

**Bauen:** `npm run android` erzeugt `release/VisBed.apk` (Debug-Version, für den eigenen Gebrauch).

**Aufs Handy:** Die APK per Kabel oder Datei aufs Handy kopieren, in der Dateien-App antippen und die Installation aus dieser Quelle erlauben. Mit USB-Debugging geht auch `~/Android/Sdk/platform-tools/adb install -r release/VisBed.apk`.

**Updates** einfach darüber installieren, dann bleiben die Daten erhalten. Das klappt, solange mit demselben Schlüssel signiert wird (siehe unten). Deinstallieren löscht alle gespeicherten Daten.

**Bauen ohne eigene Einrichtung (GitHub Actions):** Auf GitHub unter *Actions* → „Android-APK bauen“ → *Run workflow*. Nach etwa 5 Minuten liegt die APK unten auf der Seite des Laufs unter *Artifacts* (als ZIP, 30 Tage). Der Workflow läuft nur von Hand, nicht bei jedem Push.

**Signatur:** Alle Builds (GitHub und lokal) sollen mit demselben Schlüssel signiert sein, sonst lässt sich eine neue APK nicht über die installierte App installieren. Gradle nimmt ihn aus den Umgebungsvariablen `ANDROID_KEYSTORE_FILE` und `ANDROID_KEYSTORE_PASSWORD` (Alias `androiddebugkey`), ohne sie den Debug-Schlüssel des Rechners. Auf GitHub stehen dafür zwei Secrets im Repository (*Settings* → *Secrets and variables* → *Actions*): `ANDROID_KEYSTORE_BASE64` (`base64 -w0 app-signing.jks`) und `ANDROID_KEYSTORE_PASSWORD`. Der Schlüssel gehört nie ins Repository.

In der App gibt es keinen Entwicklungsserver: den Mistral-Schlüssel unter „Einstellungen“ eintragen und „merken“ ankreuzen, dann liegt er verschlüsselt mit deinem Passwort auf dem Handy.

## Speichern und Verschlüsselung

Gespeichert wird nur auf Knopfdruck in der Auswertung. Alles Gespeicherte (Auswertungen und ein gemerkter Mistral-Schlüssel) liegt verschlüsselt im Browser bzw. in der App: AES-GCM-256, der Schlüssel wird mit PBKDF2-SHA-256 (600 000 Runden) aus dem Passwort berechnet und lebt nur im Arbeitsspeicher, solange die App entsperrt ist. Nach 5 Minuten im Hintergrund sperrt sie sich. Ohne Passwort ist nichts wiederherstellbar.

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

## Entstehung

Idee, Konzept und Anforderungen kommen vom Projektautor. Umgesetzt wurde das Projekt im Dialog mit [Claude Code](https://claude.com/claude-code) (Anthropic): Die KI hat Code, Tests und Dokumentation geschrieben, der Autor hat die Richtung vorgegeben, die Ergebnisse geprüft und die App selbst getestet. Welche Commits mit KI-Beteiligung entstanden sind, zeigt die Zeile `Co-Authored-By: Claude` in der Commit-Nachricht.
