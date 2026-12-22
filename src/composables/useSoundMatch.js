/**
 * Gemeinsamer Zustand der App (Module-Level, wird von allen Komponenten geteilt).
 * Komponenten holen sich alles über useSoundMatch(), ohne Props durchzureichen.
 */
import { computed, reactive, ref, watch } from 'vue'
import { computeMatch } from '@/utils/match'
import { forget, refreshConnected } from './useProfiles'
import {
  REDIRECT_URI,
  clearTokens,
  fetchNowPlaying,
  handleCallback,
  hasClientId,
  hasTokens,
  loadTop,
  loadTop50,
  loadUser,
  startLogin,
} from '@/services/spotify'

export const SLOTS = ['A', 'B']

/** Zeiträume für Top-Künstler, Top-Tracks und Genres. */
export const RANGES = [
  { id: 'week', label: '7 Tage', text: 'der letzten 7 Tage', approx: true },
  { id: 'short', label: '4 Wochen', text: 'der letzten 4 Wochen' },
  { id: 'medium', label: '6 Monate', text: 'der letzten 6 Monate' },
  { id: 'long', label: '12 Monate', text: 'der letzten 12 Monate' },
]
export const VIEWS = ['compare', 'top50']

function readView() {
  try {
    const v = localStorage.getItem('sm_view')
    return VIEWS.includes(v) ? v : 'compare'
  } catch {
    return 'compare'
  }
}
const other = (slot) => (slot === 'A' ? 'B' : 'A')

const state = reactive({
  real: { A: null, B: null },
  loading: { A: false, B: false },
  range: 'short',
  rangeLoading: false,
  view: readView(), // siehe VIEWS
  top50: { range: 'long', cache: {}, loading: false },
  notice: null, // { kind, parts: [string | { code }] }
})

const tick = ref(Date.now()) // läuft jede Sekunde, damit der Fortschrittsbalken weiterläuft
const userOf = (slot) => state.real[slot]

const users = computed(() => ({ A: userOf('A'), B: userOf('B') }))
const connectedCount = computed(() => SLOTS.filter((s) => users.value[s]).length)
const match = computed(() => (users.value.A && users.value.B ? computeMatch(users.value.A, users.value.B) : null))

const meters = computed(() =>
  match.value
    ? [
        { label: 'Genres', value: match.value.genre },
        { label: 'Künstler', value: match.value.artists },
        { label: 'Tracks', value: match.value.tracks },
      ]
    : [],
)

/* ---------- Zeitraum ---------- */
const rangeInfo = computed(() => RANGES.find((r) => r.id === state.range) || RANGES[1])

/** Setzt die angezeigten Top-Listen eines Accounts auf den gewählten Zeitraum (lädt bei Bedarf nach). */
async function applyRange(slot, range) {
  const user = state.real[slot]
  if (!user) return
  if (!user.tops[range]) user.tops[range] = await loadTop(slot, range, user.recent)
  if (state.range !== range) return // inzwischen anderer Zeitraum gewählt
  Object.assign(user, user.tops[range])
}

async function setRange(range) {
  if (state.range === range) return
  state.range = range
  state.rangeLoading = true
  try {
    await Promise.all(SLOTS.map((s) => applyRange(s, range)))
  } catch (error) {
    state.range = 'short'
    await Promise.all(SLOTS.map((s) => applyRange(s, 'short').catch(() => {})))
    setNotice([`Dieser Zeitraum konnte nicht geladen werden (${error.message}).`])
  } finally {
    state.rangeLoading = false
  }
}

function setView(view) {
  state.view = view
  try {
    localStorage.setItem('sm_view', view)
  } catch {
    /* ignorieren */
  }
  if (view === 'top50') loadTop50Data()
}

/* ---------- Top 50 ---------- */
const top50Data = computed(() => state.top50.cache[state.top50.range] || null)

async function loadTop50Data() {
  if (state.top50.loading) return
  const range = state.top50.range
  if (state.top50.cache[range]) return
  const slot = SLOTS.find((s) => hasTokens(s))
  if (!slot) return
  state.top50.loading = true
  try {
    state.top50.cache[range] = await loadTop50(slot, range)
  } catch (error) {
    if (error.code === 'auth' || error.status === 401) {
      clearTokens(slot)
      setNotice([`Die Anmeldung von Account ${slot} ist abgelaufen. Bitte verbinde ihn neu.`])
    } else if (error.status === 403) {
      setNotice(['Spotify lässt diesen Account nicht zu. Trage seine E-Mail im Dashboard unter „User Management“ ein.'])
    } else {
      setNotice([`Die Top 50 konnten nicht geladen werden (${error.message}).`])
    }
  } finally {
    state.top50.loading = false
  }
}

function setTop50Range(range) {
  state.top50.range = range
  loadTop50Data()
}

/* ---------- Genres ---------- */
const genreRows = computed(() => {
  const { A, B } = users.value
  const shares = (user) => new Map((user ? user.genres : []).map((g) => [g.name, g.share]))
  const sharesA = shares(A)
  const sharesB = shares(B)
  const names = new Set(
    [...(A ? A.genres.slice(0, 6) : []), ...(B ? B.genres.slice(0, 6) : [])].map((g) => g.name),
  )
  return [...names]
    .map((name) => ({ name, a: sharesA.get(name) || 0, b: sharesB.get(name) || 0 }))
    .sort((x, y) => y.a + y.b - (x.a + x.b))
    .slice(0, 8)
})
const genreMax = computed(() => Math.max(...genreRows.value.flatMap((r) => [r.a, r.b]), 1))

/* ---------- Minuten ---------- */
const minutesShareA = computed(() => {
  const { A, B } = users.value
  if (!A || !B) return 50
  const total = A.minutes + B.minutes
  return total ? Math.min(78, Math.max(22, (A.minutes / total) * 100)) : 50
})
const minutesNote = computed(() => {
  const { A, B } = users.value
  if (!A || !B) return ''
  const diff = Math.abs(A.minutes - B.minutes)
  const leader = A.minutes > B.minutes ? A : B
  return diff
    ? `${leader.name} hat ${diff.toLocaleString('de-CH')} Minuten mehr gehört.`
    : 'Beide haben gleich viel gehört.'
})

/* ---------- Helfer für Komponenten ---------- */
/** Ist dieses Element auch in der Top 20 des anderen Accounts? */
const isShared = (kind, slot, id) => {
  const o = userOf(other(slot))
  return Boolean(o) && o[kind].some((item) => item.id === id)
}
const nowPosition = (now) => Math.min(now.duration, now.progress + (now.playing ? tick.value - now.at : 0))
const nowFraction = (now) => (now.duration ? nowPosition(now) / now.duration : 0)

/* ---------- Hinweise ---------- */
const setNotice = (parts, kind = 'warn', flags = {}) => {
  state.notice = { kind, parts, ...flags }
}
const setupParts = () => [
  'Trage deine Spotify Client ID in ',
  { code: '.env.local' },
  ' ein und registrierst diese Redirect URI im Dashboard: ',
  { code: REDIRECT_URI },
]
const showSetup = () => setNotice(['Zum Verbinden fehlt noch die Spotify Client ID. ', ...setupParts()])

/* ---------- Login / Daten ---------- */
async function login(slot) {
  if (!hasClientId) return showSetup()
  try {
    await startLogin(slot)
  } catch (error) {
    setNotice([error.message])
  }
}

function disconnect(slot) {
  forget(slot)
  clearTokens(slot)
  state.real[slot] = null
  state.top50.cache = {}
}

async function restore(slot) {
  if (!hasTokens(slot)) return
  state.loading[slot] = true
  try {
    state.real[slot] = await loadUser(slot)
    if (state.range !== 'short') await applyRange(slot, state.range)
  } catch (error) {
    if (error.code === 'auth' || error.status === 401) {
      clearTokens(slot)
      setNotice([`Die Anmeldung von Account ${slot} ist abgelaufen. Bitte verbinde ihn neu.`])
    } else if (error.status === 403) {
      setNotice([
        `Spotify lässt Account ${slot} nicht zu. Im Entwicklermodus muss jeder Account im Dashboard unter „User Management“ eingetragen sein.`,
      ])
    } else if (error instanceof TypeError) {
      setNotice(['Keine Verbindung zu Spotify. Prüfe dein Netzwerk und lade die Seite neu.'])
    } else {
      setNotice([`Die Daten von Account ${slot} konnten nicht geladen werden (${error.message}).`])
    }
  } finally {
    state.loading[slot] = false
  }
}

async function pollNow() {
  if (document.hidden) return
  await Promise.all(
    SLOTS.filter((s) => state.real[s]).map(async (s) => {
      try {
        state.real[s].now = await fetchNowPlaying(s)
      } catch {
        /* beim nächsten Durchlauf wieder */
      }
    }),
  )
}

/* ---------- Start / Aufräumen ---------- */
let timers = []
const onVisible = () => {
  if (!document.hidden) pollNow()
}

async function init() {
  if (timers.length) return
  if (!hasClientId) showSetup()

  const result = await handleCallback()
  if (result && !result.ok) setNotice([result.message])
  refreshConnected()
  if (hasClientId) await Promise.all(SLOTS.map(restore))
  if (state.view === 'top50') loadTop50Data()

  timers = [
    setInterval(() => {
      tick.value = Date.now()
    }, 1000),
    setInterval(pollNow, 10000),
  ]
  document.addEventListener('visibilitychange', onVisible)
}

function dispose() {
  timers.forEach(clearInterval)
  timers = []
  document.removeEventListener('visibilitychange', onVisible)
}

/** Ring-Animation: läuft nach jedem neuen Match von 0 auf den Zielwert. */
const ringPercent = ref(0)
watch(
  match,
  (m) => {
    ringPercent.value = 0
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        ringPercent.value = m ? m.total : 0
      }),
    )
  },
  { immediate: true },
)

export function useSoundMatch() {
  return {
    SLOTS,
    state,
    users,
    connectedCount,
    match,
    meters,
    genreRows,
    genreMax,
    minutesShareA,
    minutesNote,
    ringPercent,
    RANGES,
    rangeInfo,
    setRange,
    top50Data,
    setTop50Range,
    setView,
    isShared,
    nowPosition,
    nowFraction,
    login,
    disconnect,
    init,
    dispose,
  }
}
