# VisBed: Ideensammlung

Stand: 20.12.2026. Noch nichts umgesetzt. Quellen und Links: [QUELLEN.md](QUELLEN.md)

## Grundidee

Man bespricht ein **konkretes Problem** mit einem Chatbot. Der Chatbot achtet darauf, welche Gründe und Bedürfnisse dahinterstecken könnten, und weist darauf hin. Daraus entsteht eine Grafik mit Gewichtung, die man selbst verändern kann.

Ziel: für sich ausloten, welche Aspekte, Gründe und Bedürfnisse hinter einem Problem stecken und wie stark sie jeweils wiegen (z. B. 20 % Sicherheit, 50 % soziale Interaktion).

## Bisher festgehalten (von Jack)

- Im Mittelpunkt steht die genaue Analyse eines spezifischen Problems, **eher kein Tagebuch**.
- Optisch ungefähr wie **Life Map AI** (Karte mit Kreisen).
- Der Fokus der Karte liegt auf **Gründen und Bedürfnissen**, eher nicht auf den direkten Umständen. Noch nicht endgültig entschieden.
- Gewichtung durch den Chatbot und/oder von Hand in der Grafik.
- Am Ende am besten eine App, eventuell zuerst eine Web-App, die man leicht online bereitstellen kann.
- Perceived Causal Networks sind als Ansatz sehr spannend.

### Gewünschter Ablauf (von Jack)

1. **Einstieg:** ein Problem erzählen oder, je nachdem, zuerst ein Gefühl aus einer grafisch schön gestalteten Liste auswählen.
2. **Grafik mit Vermutungen:** Um das Problem erscheinen mehrere verbundene, zunächst ausgegraute Bubbles mit möglichen Gründen/Bedürfnissen.
3. **Antippen und entscheiden:** „passt“ oder „passt eher nicht“, oder per Slider angeben, zu wie viel Prozent es sich stimmig anfühlt.
4. **Selbst gewichten** ist sehr wichtig.
5. **Speichern** langfristig, für die Demo nicht nötig.

### Bubble-Menü und Chat (von Jack)

- Der Einstieg darf ruhig ein Chatbot sein, gerade bei „Ich habe ein Problem“.
- Tippt man auf eine Bubble, öffnet sich ein Pop-up: X (ablehnen), Haken (passt), Slider und Chat.
- Entweder visuell per Slider gewichten oder im Chat darüber sprechen, was gemeint ist.
- Im Pop-up verschiedene Beleuchtungspunkte direkt auswählbar, von denen aus ein Chat startet.

### Grundsätze (von Jack)

- Langfristig **Open Source**, auch aus Datenschutzgründen.
- Man kann in der App eine **eigene API anbinden**.
- **Kein medizinisches Versprechen**, nirgends. Nur Selbstreflexion/Analyse, mit sichtbarem Hinweis ähnlich wie bei Life Map AI („Inspired by psychological ideas, CBT-informed reflection and systems analysis. Not a clinical or therapeutic service.“).

### Ergänzungen (von Jack, 20.12.2026)

- Startseite erklärt den Arbeitstitel (VisBed = Visualisierung von Bedürfnissen) und das Ziel: sich selbst, das Problem oder Gefühl besser verstehen und einordnen.
- Anfangs wenige Bubbles, damit es nicht überwältigt; Knopf „Irgendwas fehlt.“ holt per KI weitere Vorschläge.
- KI direkt einbinden, mit Mistral; Projekt in Git versionieren.

## Stand der Umsetzung (20.12.2026)

- Demo ohne KI auf `main`; KI-Anbindung auf Zweig `ki-anbindung`.
- Mistral: Vorschläge als strukturierte JSON-Antwort, „Irgendwas fehlt.“ (3 weitere, ohne Wiederholungen, berücksichtigt Abgelehntes und Gewichte), Chat je Bubble mit Streaming. Beleuchtungspunkte starten mit KI den Chat, ohne KI öffnen sie ein Notizfeld.
- Start mit 5 Bubbles, höchstens 12.
- Eigener Schlüssel in den Einstellungen (direkt aus dem Browser, EU-Rechenzentrum voreingestellt) oder beim Entwickeln aus `.env` über den Entwicklungsserver.
- Vorschläge aus dem Gespräch (Idee von Jack): Nach jeder Chat-Antwort prüft die KI, ob weitere Gründe/Bedürfnisse anklingen (0–2). Sie erscheinen im Chat unter „Könnte auch mitspielen“; mit „+ Karte“ landen sie als graue Bubble, die an der besprochenen Bubble hängt statt an der Mitte (erster Schritt Richtung Perceived Causal Networks).
- Bubbles frei verschiebbar (Entscheidung Jack: frei anordnen, Gewicht weiter per Slider); andere weichen aus; „Platz wieder automatisch wählen“ im Pop-up.
- Startseite schlicht (Wunsch Jack): nur „Was geht dir gerade durch den Kopf?“ und die zwei Einstiege; KI-Hinweis nur kurz in der Fußzeile. Erst einmal für private Nutzung.
- KI-Anweisungen überarbeitet (20.12.2026): Definition Grund/Bedürfnis, alle Bedürfnisse mit Beschreibung und Unterbedürfnissen, Vorgehen, Qualitätsregeln, Beispiel, kurze verdeckte Analyse vor den Vorschlägen. Vergleich auf 6 Testproblemen: Small mit neuen Anweisungen klar besser als vorher (~2,5 s); Small mit Nachdenken kaum besser (4–9 s); Large am besten, aber 16–65 s (denkt immer nach). Standard bleibt `mistral-small-latest`.
- Gemessen: Netz ist nicht der Engpass (Mini-Anfrage 0,3 s, Ping 14 ms); Vorschläge dauern ~2–2,5 s, Chat zeigt das erste Wort nach 0,3 s.
- Später: Spracheingabe (Speech-to-Text).
- Problem in der Mitte antippbar (Wunsch Jack): eigenes Pop-up mit Beleuchtungspunkten („Was ist passiert?“, „Welche Gedanken kreisen?“, „Was fühle ich dabei?“, „Seit wann ist das so?“); mit KI eröffnet die KI das Gespräch mit einer passenden Frage. Alles, was dort erzählt wird, fließt in spätere Vorschläge und Bubble-Chats ein.
- Gesprächsführung im Chat (Hinweis Jack): nicht zusammenfassen, sondern nachfragen, was dahintersteckt; eigene Fragen der Person („War das richtig?“) nach ihrer Sorge hin öffnen; auffällige Wörter klären; nie vorwurfsvoll. Haltung übernommen aus dem Mockup-Projekt (backend/src/prompts.rs, ZUHOEREN). Gleiches Modell (Mistral Small), der Unterschied lag an den Anweisungen.
- Modelle getrennt (Wunsch Jack): Gespräche mit Mistral Large (genauere Nachfragen, 5–25 s), Bubble-Vorschläge mit Small (rund 2 s). In den Einstellungen änderbar.
- Pop-up: erst Slider, dann „✕ Passt nicht“ / „✓ Spielt mit“ als Bestätigung; beide schließen das Pop-up (Wunsch Jack).
- „Woher kommt das?“ (Wunsch Jack): neuer Beleuchtungspunkt in jedem Pop-up und eigener Abschnitt in der Auswertung für alle Gründe, die mitspielen (stärkste zuerst). KI erkundet frühere Erlebnisse und früh gelernte Sätze behutsam: einladen statt drängen, keine Schuldzuweisung, keine Diagnose; bei schweren Erfahrungen würdigen, nicht vertiefen, auf Therapie oder Beratung hinweisen.
- Speichern (Wunsch Jack): In der Auswertung manuell speichern, nur im Browser (localStorage). Je mitspielendem Grund eine Notiz „Woher kommt das bei mir?“; die KI fasst sie aus dem Gespräch zusammen, in Ich-Form und nur mit dem, was die Person selbst gesagt oder bestätigt hat. Startseite listet Gespeichertes zum Öffnen und Löschen.
- Später (Jack): Aus den gesammelten Erinnerungen ableiten, wie viel Einfluss ein Ereignis noch hat, etwa wenn dieselbe Herkunft bei mehreren Problemen auftaucht. Dafür wäre ein eigenes Feld je Erlebnis sinnvoll (statt nur Freitext), damit man Erlebnisse über Auswertungen hinweg verknüpfen kann.
- Verschlüsselung (Wunsch Jack): Alles Gespeicherte und der gemerkte Mistral-Schlüssel liegen verschlüsselt vor (AES-GCM, Schlüssel aus Passwort per PBKDF2), entsperrt nur während die App offen ist; Auto-Sperre nach 5 min im Hintergrund.
- Android-App (Wunsch Jack, Handy mit /e/OS): Capacitor-Hülle, `npm run android` baut `release/VisBed.apk` zum manuellen Übertragen. Später denkbar: Entsperren per Fingerabdruck (Android Keystore), Spracheingabe, Veröffentlichung über F-Droid.
- „Ja“ bedeutet überall „spielt beim Problem mit“ (Hinweis Jack): Bedürfnisse werden als Mangel/Sorge erfragt; Knopf „Spielt mit“, Slider „Wie stark spielt das mit?“.
- Krisenhinweis: Die KI meldet Anzeichen für eine akute Krise, die App zeigt dann Telefonseelsorge und 112.

## Einordnung der Vorbilder

| Vorbild | Interessant | Passt nicht / fehlt |
|---|---|---|
| Life Map AI | Optik, Nähe zur Mitte = Einfluss | zeigt eher Lebensumstände als Bedürfnisse |
| Insight You | vom Prinzip her nah dran, korrigierbares Netz | Tagebuch |
| NVC AI | Chat erkennt Gefühle und Bedürfnisse | das Visuelle |
| Elora | – | passt eher weniger |
| Perceived Causal Networks | Menschen gewichten Ursachen selbst | Forschungsmethode, kein fertiges Produkt |

## Vorschläge (von Claude, noch nicht entschieden)

### Ablauf (erster Entwurf, wo abweichend gilt Jacks Ablauf oben)
1. Problem erzählen: Der Chatbot fragt nach Situation, Gefühlen und was daran wichtig ist.
2. Vermutungen als Fragen anbieten; man bestätigt, verwirft oder formuliert um.
3. Die Karte entsteht mit: Problem → Gründe → Bedürfnisse. Jeder Punkt verweist auf die Aussage, aus der er stammt.
4. Selbst gewichten: Kreise verändern, ergänzen, löschen.
5. Auswerten: Was überrascht? Was wäre ein kleiner nächster Schritt?

### Karte
- Problem in der Mitte, Gründe und Bedürfnisse als Kreise darum.
- Je näher an der Mitte und/oder je größer, desto wichtiger.
- Umstände könnten klein, ausblendbar oder als Text am jeweiligen Grund erscheinen.
- Idee aus den Perceived Causal Networks: Verbindungen bekommen eine eigene Stärke („Wie sehr trägt A zu B bei?“).

### Gewichtung
- Jedes Bedürfnis einzeln von 0 bis 10 bewerten, Prozentanteile daraus berechnen.
- KI-Vorschlag und eigene Einschätzung getrennt halten (neuer Vorschlag: KI-Wert gar nicht oder erst nachträglich zeigen).
- Prozentwerte sind Einschätzungen, keine Messwerte.

### Bubbles (Ergänzung zu Jacks Ablauf)
- Grau = Vermutung; bestätigt = farbig; „passt eher nicht“ = verblasst und rückt an den Rand, bleibt aber zurückholbar.
- Slider verändert Größe und Abstand zur Mitte sofort sichtbar.
- Slider heißt „Wie sehr trifft das zu?“ (0–100 % je Bubble). Die Werte müssen zusammen nicht 100 ergeben; Anteile nur in der Auswertung.
- Graue Bubbles ohne Prozentwert der KI, damit deren Schätzung nicht beeinflusst.
- Eigene Bubbles ergänzen können.
- Einstieg über ein Gefühl: danach kurz fragen, worum es geht.
- Demo zuerst mit vorbereiteten Beispielen ohne KI, danach KI anschließen.

### Chat an der Bubble
- Beleuchtungspunkte, z. B.: „Was ist damit gemeint?“, „Woran merke ich das?“, „Wann war es anders?“, „Was bräuchte ich?“
- Der Chat kennt das Problem und die angetippte Bubble.
- Der Chat kann Änderungen vorschlagen (umbenennen, aufteilen, neue Bubble), übernommen wird erst nach Bestätigung. Den Slider stellt man immer selbst.

### Eigene API
- Schlüssel bleibt lokal auf dem Gerät; die App spricht direkt mit dem gewählten Anbieter, kein eigener Server nötig.
- Mehrere Anbieter über eine gemeinsame Schnittstelle, auch lokale Modelle (z. B. Ollama), dann verlässt der Text das Gerät nicht.
- Vor dem ersten Chat anzeigen, an wen der Text geht.
- Nachteil: Ein eigener API-Schlüssel ist für viele eine Hürde. Deshalb Beispielmodus ohne KI behalten.

### Hinweistext (Entwurf)
> VisBed ist ein Werkzeug zur Selbstreflexion, inspiriert von psychologischen Bedürfnismodellen. Es stellt keine Diagnosen und ersetzt keine Beratung oder Therapie. Die Vorschläge stammen von einer KI und können falsch sein. Was zutrifft, entscheidest du.

### Bedürfnisliste
13 Grundbedürfnisse nach Desmet & Fokkinga (2020), sinngemäß übersetzt: Autonomie, Schönheit, Komfort, Gemeinschaft, Kompetenz, Fitness, Wirksamkeit, Moral, Sinn, Anerkennung, Verbundenheit, Sicherheit, Anregung. Je vier Unterbedürfnisse. Lizenz CC BY, also mit Namensnennung nutzbar.

### Technik
**Umgesetzt in der Demo (20.12.2026):** Svelte 5 + TypeScript + Vite, kein Server, Kernlogik in `src/core/` getrennt von der Oberfläche, Vermutungen über austauschbare Provider in `src/providers/`. Rust/WebAssembly bewusst nicht, da kein Rechenengpass; Rust später eventuell über Tauri als App-Hülle. Details: README.md.
In der App heißt „Relatedness“ kurz „Nähe“, „Comfort“ „Ruhe“, „Fitness“ „Energie“, „Morality“ „Werte“.

Ursprüngliche Vorschläge:
- React + TypeScript als installierbare Web-App, später Capacitor für die App-Stores.
- Karte mit React Flow oder D3.
- Kein eigener Server nötig, weil man die eigene API anbindet (ersetzt die frühere Server-Idee); das Modell liefert Chattext und Kartendaten in festem Format.
- Grobe Kosten: 0,02 $ (Haiku 5.5) bis 0,36 $ (Sonnet 5.5) pro Gespräch. Annahme: 20 Runden, 140.000 Eingabe- und 8.000 Ausgabe-Tokens, ohne Caching, Preise vom Dezember 2026.
- Anfangs nur lokal im Browser speichern. Der Chattext geht trotzdem an den KI-Anbieter.

### Zu beachten
- Datenschutz: Gespräche können Gesundheitsdaten enthalten (Art. 9 DSGVO), in der Regel ausdrückliche Einwilligung nötig.
- Als Selbstreflexion gestalten und bewerben, nicht als Diagnose oder Therapie (Medizinprodukterecht).
- Kenntlich machen, dass man mit einer KI spricht (EU AI Act, Art. 50).
- Der Bot soll fragen statt behaupten, nicht nur zustimmen und in Krisen auf echte Hilfe verweisen.
- Vor einer Veröffentlichung rechtlich prüfen lassen.

### Reihenfolge
1. Gespräch testen: nur der Chatbot, mit 5 bis 10 echten Problemen.
2. Prototyp: Chat und veränderbare Karte.
3. Test mit einigen Leuten: Hilft die Karte mehr als der Chat allein?
4. Online stellen: Datenschutz, Krisenhinweise, Kostenlimit.
5. Ausbauen, dann App-Stores.

## Offene Fragen

- Welche Open-Source-Lizenz (z. B. AGPL oder MIT)?
- Erst nur für Jack oder von Anfang an für andere?
- Sollen Umstände auf der Karte erscheinen, und wenn ja, wie?
- Nur Problem → Gründe → Bedürfnisse, oder auch Verbindungen untereinander (wie bei Perceived Causal Networks)?
- Was bedeutet die Darstellung: Größe, Abstand zur Mitte oder beides = Gewicht?
- Welcher KI-Anbieter, und wie sieht es mit dem Datentransfer in die USA aus?
