/**
 * Profile der verbundenen Accounts (A bis E) mit Top 50 je Zeitraum.
 * Grundlage für Entdecken, Jahrzehnte und Entwicklung.
 * Daten werden erst beim Bedarf geladen und danach zwischengespeichert.
 */
import { computed, reactive } from 'vue'
import { buildUser } from '@/utils/analysis'
import { clearTokens, hasClientId, hasTokens, loadMe, loadTop50 } from '@/services/spotify'

export const ALL_SLOTS = ['A', 'B', 'C', 'D', 'E']

const store = reactive({
  connected: Object.fromEntries(ALL_SLOTS.map((s) => [s, false])),
  me: {},
  ranges: Object.fromEntries(ALL_SLOTS.map((s) => [s, {}])),
  loading: Object.fromEntries(ALL_SLOTS.map((s) => [s, false])),
  errors: {},
})

/** Liest aus dem Speicher, welche Accounts angemeldet sind. */
export function refreshConnected() {
  ALL_SLOTS.forEach((s) => {
    store.connected[s] = hasClientId && hasTokens(s)
  })
}

const friendly = (error, slot) => {
  if (error.code === 'auth' || error.status === 401) return `Die Anmeldung von Account ${slot} ist abgelaufen. Bitte verbinde ihn neu.`
  if (error.status === 403) return `Spotify lässt Account ${slot} nicht zu. Trage seine E-Mail im Dashboard unter „User Management“ ein.`
  if (error instanceof TypeError) return 'Keine Verbindung zu Spotify. Prüfe dein Netzwerk.'
  return `Account ${slot} konnte nicht geladen werden (${error.message}).`
}

const inflight = {}

/** Lädt Name und Top 50 eines Accounts für einen Zeitraum ('short' | 'medium' | 'long'). */
export function ensureRange(slot, range) {
  if (!store.connected[slot] || store.ranges[slot][range]) return Promise.resolve()
  const key = `${slot}:${range}`
  if (inflight[key]) return inflight[key]

  inflight[key] = (async () => {
    store.loading[slot] = true
    try {
      if (!store.me[slot]) store.me[slot] = await loadMe(slot)
      const top = await loadTop50(slot, range)
      store.ranges[slot][range] = buildUser(store.me[slot].name, store.me[slot].image, top.allArtists, top.allTracks)
      delete store.errors[slot]
    } catch (error) {
      if (error.code === 'auth' || error.status === 401) {
        clearTokens(slot)
        store.connected[slot] = false
      }
      store.errors[slot] = friendly(error, slot)
    } finally {
      store.loading[slot] = false
      delete inflight[key]
    }
  })()
  return inflight[key]
}

/** Lädt mehrere Accounts und Zeiträume parallel. */
export function ensure(slots = ALL_SLOTS, ranges = ['long']) {
  return Promise.all(slots.flatMap((s) => ranges.map((r) => ensureRange(s, r))))
}

/** Account abmelden und seine Daten vergessen. */
export function forget(slot) {
  clearTokens(slot)
  store.connected[slot] = false
  store.me[slot] = null
  store.ranges[slot] = {}
  delete store.errors[slot]
}

/**
 * Alle Accounts mit geladenen Daten für einen Zeitraum, in der Reihenfolge A bis E.
 * @returns {{ slot: string, name: string, image: string|null, user: object }[]}
 */
export function peopleFor(range = 'long') {
  return ALL_SLOTS.filter((s) => store.ranges[s][range]).map((s) => ({
    slot: s,
    name: store.ranges[s][range].name,
    image: store.ranges[s][range].image,
    user: store.ranges[s][range],
  }))
}

/** Ein einzelner Account für einen Zeitraum oder null. */
export function profileOf(slot, range = 'long') {
  return peopleFor(range).find((p) => p.slot === slot)?.user || null
}

export function useProfiles() {
  const connectedSlots = computed(() => ALL_SLOTS.filter((s) => store.connected[s]))
  const busy = computed(() => ALL_SLOTS.some((s) => store.loading[s]))
  return {
    ALL_SLOTS,
    store,
    connectedSlots,
    busy,
    ensure,
    ensureRange,
    peopleFor,
    profileOf,
    forget,
    refreshConnected,
  }
}
