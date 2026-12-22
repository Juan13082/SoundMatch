/**
 * Spotify-Anbindung: Login (Authorization Code Flow mit PKCE), Token-Verwaltung und API-Abfragen.
 * Kein Backend und kein Client Secret nötig. Tokens liegen pro Account-Slot ("A" / "B") im localStorage.
 */
import { genresFrom } from '@/utils/match'

const CLIENT_ID = (import.meta.env.VITE_SPOTIFY_CLIENT_ID || '').trim()
export const hasClientId = CLIENT_ID.length > 0
export const REDIRECT_URI =
  (import.meta.env.VITE_SPOTIFY_REDIRECT_URI || '').trim() ||
  window.location.origin + import.meta.env.BASE_URL

const SCOPES = [
  'user-read-private',
  'user-top-read',
  'user-read-currently-playing',
  'user-read-playback-state',
  'user-read-recently-played',
].join(' ')

const API = 'https://api.spotify.com/v1'
const AUTH_URL = 'https://accounts.spotify.com/authorize'
const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const PKCE_KEY = 'sm_pkce'
const tokenKey = (slot) => `sm_tokens_${slot}`

/* ---------- Storage ---------- */
const store = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key))
    } catch {
      return null
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* Speicher voll oder gesperrt: ignorieren */
    }
  },
  del(key) {
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignorieren */
    }
  },
}

export const hasTokens = (slot) => Boolean(store.get(tokenKey(slot)))
export const clearTokens = (slot) => store.del(tokenKey(slot))

/* ---------- Login (PKCE) ---------- */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
const randomString = (length) =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)), (x) => ALPHABET[x % ALPHABET.length]).join('')
const base64Url = (buffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

/** Leitet zu Spotify weiter. Wirft einen Fehler, wenn der Browser kein WebCrypto bietet. */
export async function startLogin(slot) {
  if (!window.crypto?.subtle) {
    throw new Error('Die Anmeldung braucht eine sichere Verbindung. Öffne die Seite über https oder über http://127.0.0.1.')
  }
  const verifier = randomString(96)
  const state = `${slot}.${randomString(16)}`
  store.set(PKCE_KEY, { verifier, state })
  const challenge = base64Url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))

  window.location.href =
    AUTH_URL +
    '?' +
    new URLSearchParams({
      client_id: CLIENT_ID,
      response_type: 'code',
      redirect_uri: REDIRECT_URI,
      scope: SCOPES,
      code_challenge_method: 'S256',
      code_challenge: challenge,
      state,
      show_dialog: 'true', // erlaubt den Wechsel auf einen anderen Spotify-Account ("Nicht du?")
    })
}

async function tokenRequest(body) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...body }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error_description || data.error || 'Token-Fehler')
  return data
}

function saveTokens(slot, response, previous) {
  const saved = {
    access_token: response.access_token,
    refresh_token: response.refresh_token || previous?.refresh_token || null,
    expires_at: Date.now() + Math.max(30, (response.expires_in || 3600) - 60) * 1000,
  }
  store.set(tokenKey(slot), saved)
  return saved
}

/**
 * Wertet die Rückkehr von Spotify aus (?code=... oder ?error=...).
 * @returns {Promise<null | { ok: true, slot: string } | { ok: false, message: string }>}
 */
export async function handleCallback() {
  const query = new URLSearchParams(window.location.search)
  if (!query.has('code') && !query.has('error')) return null

  const pkce = store.get(PKCE_KEY)
  store.del(PKCE_KEY)
  window.history.replaceState({}, '', window.location.pathname)

  if (query.get('error')) return { ok: false, message: `Die Anmeldung wurde abgebrochen (${query.get('error')}).` }
  if (!pkce || pkce.state !== query.get('state')) {
    return { ok: false, message: 'Die Anmeldung konnte nicht bestätigt werden. Bitte versuche es nochmal.' }
  }

  const slot = pkce.state.split('.')[0]
  try {
    const response = await tokenRequest({
      grant_type: 'authorization_code',
      code: query.get('code'),
      redirect_uri: REDIRECT_URI,
      code_verifier: pkce.verifier,
    })
    saveTokens(slot, response)
    return { ok: true, slot }
  } catch (error) {
    return { ok: false, message: `Account ${slot} konnte nicht verbunden werden: ${error.message}` }
  }
}

/* ---------- Tokens und API ---------- */
const authError = () => Object.assign(new Error('auth'), { code: 'auth' })
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const refreshing = {}

async function getToken(slot) {
  const tokens = store.get(tokenKey(slot))
  if (!tokens) return null
  if (tokens.expires_at > Date.now()) return tokens.access_token
  if (!tokens.refresh_token) throw authError()

  // Parallele Aufrufe teilen sich eine Erneuerung (Refresh Tokens können rotieren)
  if (!refreshing[slot]) {
    refreshing[slot] = (async () => {
      try {
        const response = await tokenRequest({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token })
        return saveTokens(slot, response, tokens).access_token
      } catch (error) {
        if (error instanceof TypeError) throw error // Netzwerkfehler: Anmeldung behalten
        throw authError()
      } finally {
        delete refreshing[slot]
      }
    })()
  }
  return refreshing[slot]
}

async function api(slot, path, retry = true, options = {}) {
  const token = await getToken(slot)
  if (!token) throw authError()

  const headers = { Authorization: `Bearer ${token}` }
  if (options.body) headers['Content-Type'] = 'application/json'
  const res = await fetch(API + path, { method: options.method || 'GET', headers, body: options.body })
  if (res.status === 204) return null
  if (res.status === 401 && retry) {
    const tokens = store.get(tokenKey(slot))
    if (tokens) store.set(tokenKey(slot), { ...tokens, expires_at: 0 })
    return api(slot, path, false, options)
  }
  if (res.status === 429 && retry) {
    await sleep((Number(res.headers.get('Retry-After')) || 2) * 1000)
    return api(slot, path, false, options)
  }
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status })
  return res.json()
}

/* ---------- Aufbereitung ---------- */
function pickImage(images, minWidth = 64) {
  if (!images?.length) return null
  const sorted = [...images].sort((a, b) => (a.width || 0) - (b.width || 0))
  return (sorted.find((img) => (img.width || 0) >= minWidth) || sorted[sorted.length - 1]).url
}

const normArtist = (a) => ({ id: a.id, name: a.name, image: pickImage(a.images, 300), genres: a.genres || [] })
const normTrack = (t) => ({
  id: t.id,
  name: t.name,
  artist: (t.artists || []).map((a) => a.name).join(', '),
  image: pickImage(t.album?.images, 300),
  year: Number((t.album?.release_date || '').slice(0, 4)) || null,
  duration: t.duration_ms || 0,
})

function normNow(data) {
  if (!data?.item) return null
  const item = data.item
  return {
    title: item.name,
    artist: item.artists ? item.artists.map((a) => a.name).join(', ') : item.show?.publisher || item.show?.name || '',
    image: pickImage((item.album || item).images),
    duration: item.duration_ms || 0,
    progress: data.progress_ms || 0,
    playing: Boolean(data.is_playing),
    at: Date.now(),
  }
}

/** Meistgespielter Song der letzten 7 Tage; ohne Wiederholung der Top-Track der letzten 4 Wochen. */
function pickTopSong(recent, topTracks) {
  const counts = new Map()
  recent.forEach((entry) => {
    if (!entry.track) return
    const current = counts.get(entry.track.id) || { track: entry.track, count: 0 }
    current.count += 1
    counts.set(entry.track.id, current)
  })
  let best = null
  counts.forEach((entry) => {
    if (!best || entry.count > best.count) best = entry
  })
  if (best && best.count >= 2) {
    return { ...normTrack(best.track), note: `${best.count}× in den letzten 7 Tagen gehört` }
  }
  if (topTracks[0]) return { ...topTracks[0], note: 'Meistgehört der letzten 4 Wochen' }
  return null
}

/** Lädt alle Daten eines Accounts. */
export async function loadUser(slot) {
  const [me, topArtists, topTracks, recentlyPlayed, nowPlaying] = await Promise.all([
    api(slot, '/me'),
    api(slot, '/me/top/artists?time_range=short_term&limit=20'),
    api(slot, '/me/top/tracks?time_range=short_term&limit=20'),
    api(slot, '/me/player/recently-played?limit=50').catch(() => null),
    api(slot, '/me/player/currently-playing?additional_types=episode').catch(() => null),
  ])

  const artists = (topArtists.items || []).map(normArtist)
  const tracks = (topTracks.items || []).map(normTrack)
  const recent = (recentlyPlayed?.items || []).filter((entry) => Date.parse(entry.played_at) >= Date.now() - WEEK_MS)
  // Die API liefert keine Wochenminuten; wir summieren die Dauer der zuletzt gespielten Songs.
  const minutes = Math.round(recent.reduce((sum, entry) => sum + (entry.track?.duration_ms || 0), 0) / 60000)

  const short = { artists, tracks, genres: genresFrom(artists) }

  return {
    name: me.display_name || me.id,
    image: pickImage(me.images, 96),
    ...short, // aktuell angezeigte Top-Listen (zuerst 4 Wochen)
    tops: { short }, // Zwischenspeicher je Zeitraum
    recent, // gespielte Songs der letzten 7 Tage, Grundlage für den 7-Tage-Zeitraum
    minutes,
    topSong: pickTopSong(recent, tracks),
    now: normNow(nowPlaying),
  }
}

/* ---------- Zeiträume ---------- */
// Spotify bietet für Top-Listen nur diese drei Zeiträume. "week" wird aus den zuletzt gespielten Songs berechnet.
const RANGE_API = { short: 'short_term', medium: 'medium_term', long: 'long_term' }

/** Top-Künstler, Top-Tracks und Genres für einen Zeitraum ('week' | 'short' | 'medium' | 'long'). */
export async function loadTop(slot, range, recent = []) {
  if (range === 'week') return topFromRecent(slot, recent)

  const timeRange = RANGE_API[range]
  const [topArtists, topTracks] = await Promise.all([
    api(slot, `/me/top/artists?time_range=${timeRange}&limit=20`),
    api(slot, `/me/top/tracks?time_range=${timeRange}&limit=20`),
  ])
  const artists = (topArtists.items || []).map(normArtist)
  return { artists, tracks: (topTracks.items || []).map(normTrack), genres: genresFrom(artists) }
}

/**
 * 7-Tage-Näherung: Spotify liefert nur die letzten 50 gespielten Songs.
 * Ranking nach Anzahl der Wiedergaben, bei Gleichstand gewinnt der zuletzt gespielte.
 * Genres und Bilder der Künstler kommen aus Einzelabfragen, da die Songliste sie nicht enthält.
 */
async function topFromRecent(slot, recent) {
  const tracks = new Map()
  const artists = new Map()

  recent.forEach((entry, index) => {
    const track = entry.track
    if (!track) return
    const t = tracks.get(track.id) || { track, count: 0, first: index }
    t.count += 1
    tracks.set(track.id, t)
    ;(track.artists || []).forEach((a) => {
      const current = artists.get(a.id) || { id: a.id, name: a.name, count: 0, first: index }
      current.count += 1
      artists.set(a.id, current)
    })
  })

  const rank = (map) => [...map.values()].sort((x, y) => y.count - x.count || x.first - y.first)
  const rankedTracks = rank(tracks).slice(0, 20).map((e) => normTrack(e.track))
  const rankedArtists = rank(artists).slice(0, 12)

  const details = await Promise.allSettled(rankedArtists.map((a) => api(slot, `/artists/${a.id}`)))
  const list = rankedArtists.map((a, i) => {
    const detail = details[i].status === 'fulfilled' ? details[i].value : null
    return detail ? normArtist(detail) : { id: a.id, name: a.name, image: null, genres: [] }
  })

  return { artists: list, tracks: rankedTracks, genres: genresFrom(list) }
}

/** Top 50 Künstler und Top 50 Tracks für einen Zeitraum ('short' | 'medium' | 'long'). */
export async function loadTop50(slot, range) {
  const timeRange = RANGE_API[range]
  const [artists, tracks] = await Promise.all([
    api(slot, `/me/top/artists?time_range=${timeRange}&limit=50`),
    api(slot, `/me/top/tracks?time_range=${timeRange}&limit=50`),
  ])
  return {
    allArtists: (artists.items || []).map(normArtist),
    allTracks: (tracks.items || []).map(normTrack),
  }
}

/** Name und Bild eines Accounts. */
export async function loadMe(slot) {
  const me = await api(slot, '/me')
  return { name: me.display_name || me.id, image: pickImage(me.images, 96) }
}

/** Nur den aktuell laufenden Song abfragen (für das Polling). */
export async function fetchNowPlaying(slot) {
  return normNow(await api(slot, '/me/player/currently-playing?additional_types=episode'))
}
