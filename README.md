# SoundMatch (Vue 3 + Vite)

Vergleicht die Spotify-Statistiken von zwei Accounts und zeigt deine Top 50 Sänger und Lieder.
Zum Verbinden braucht die Seite eine Spotify Client ID (siehe unten).

## Ansichten

| Tab | Was du siehst |
|---|---|
| **Vergleich** | Zwei Accounts (A und B, oben in der Kopfzeile) nebeneinander: Match-Score, Läuft gerade, Genres, Top-Künstler, Top-Tracks, Minuten, Song der Woche, Jahrzehnte, Entdecken. Zeitraum umschaltbar (7 Tage, 4 Wochen, 6 Monate, 12 Monate). Match als Bild speichern. |
| **Top 50** | Deine 50 meistgehörten Sänger und Lieder (4 Wochen, 6 Monate, 12 Monate) und „Was sich geändert hat“ (neu dabei, Aufsteiger, weniger gehört, neue Lieblingssongs). |

Oben rechts wechselst du zwischen hellem und dunklem Modus.

## In WebStorm öffnen

1. **File → Open** und den Ordner `soundmatch-vue` wählen. Vue wird von WebStorm direkt unterstützt.
2. Node.js (Version 18 oder neuer) muss installiert sein.
3. Im Terminal (`Alt+F12`): `npm install`
4. Spotify einrichten (siehe unten) und die Client ID in `.env.local` eintragen.
5. Starten mit `npm run dev` und `http://127.0.0.1:5173/` öffnen. Nicht `localhost` verwenden.

Falls „Port 5173 is already in use“ erscheint, läuft noch ein alter Server. Beenden mit
`Stop-Process -Id (Get-NetTCPConnection -LocalPort 5173).OwningProcess -Force` (PowerShell).

## Spotify einrichten

1. Im [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) eine App erstellen.
   - **Redirect URI:** `http://127.0.0.1:5173/` (genau so, mit Slash am Ende)
   - **API:** Web API
2. Unter **User Management** jeden Account mit seiner Spotify-E-Mail eintragen (höchstens 5 Personen).
3. `.env.example` nach `.env.local` kopieren und die **Client ID** eintragen:
   ```
   VITE_SPOTIFY_CLIENT_ID=deine_client_id
   ```
   Ein Client Secret braucht es nicht. Dev-Server danach neu starten.
4. In der Seite bei einem Account auf **Verbinden** klicken. Jede Person meldet sich mit ihrem eigenen Spotify an. Zeigt Spotify automatisch den falschen Account, auf **Nicht du?** klicken.

## Einschränkungen von Spotify

- **Entwicklermodus (Stand Februar 2026):** Der Besitzer der App braucht Spotify Premium, und neue Apps sind auf 5 Nutzer begrenzt. Quelle: [Spotify Migration Guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide).
- **Top-Listen** gibt es nur für 4 Wochen, 6 Monate und 12 Monate (Spotify nennt sie short, medium und long term). Die 7 Tage im Vergleich sind eine Näherung aus den zuletzt gespielten Songs, höchstens 50.
- **Gesamthörzeit und Wiedergabezahlen** liefert die Web API nicht. Die Minuten im Vergleich sind geschätzt, Echte Hörzeiten gäbe es nur mit Spotifys Datenexport „Erweiterter Streaming-Verlauf“.
- **Läuft gerade** zeigt nichts an, wenn jemand in einer privaten Hörsitzung ist.

## Projektstruktur

```
src/
  main.js                     Einstieg, Theme beim Start
  App.vue                     Seitenaufbau und Tab-Auswahl
  styles/main.css             Design-Tokens (dunkel und hell) und gemeinsame Bausteine
  composables/
    useSoundMatch.js          Zustand: Vergleich, Top 50, Ansicht, Login
    useProfiles.js            Profile der Accounts mit Top-Listen je Zeitraum
  services/
    spotify.js                Login (PKCE), Token-Erneuerung, API-Abfragen
  utils/
    match.js                  Match-Berechnung (Gewichte in MATCH_WEIGHTS)
    analysis.js               Entdecken, Jahrzehnte, Entwicklung
    shareCard.js              Teilen-Bild zeichnen und speichern
    theme.js                  Hell/Dunkel
    format.js                 Formatierungs-Helfer, Slot-Farben
  components/
    AppHeader, ViewTabs, ThemeToggle, NoticeBar
    MatchHero, RangePicker, NowPlayingCard, GenreChart, TopList, MinutesCompare, TopSongCard, CompareExtras
    Top50View, Top50Lists, EvolutionPanel, ShareButton
    SectionBlock, SlotPair, CoverArt, EmptyPanel
```

## So wird der Match berechnet

| Anteil | Gewicht | Berechnung |
|---|---|---|
| Genres | 55 % | Cosine-Ähnlichkeit der Genre-Anteile aus den Top-Künstlern (höhere Plätze zählen mehr) |
| Künstler | 30 % | Überschneidung der Listen (Dice-Koeffizient, Wurzel) |
| Tracks | 15 % | Überschneidung der Listen (Dice-Koeffizient, Wurzel) |

## Build

```
npm run build
```
Das Ergebnis liegt in `dist/`. Beim Hosting muss die Redirect URI im Dashboard auf die echte Adresse zeigen (https), und `VITE_SPOTIFY_CLIENT_ID` muss beim Build gesetzt sein.
