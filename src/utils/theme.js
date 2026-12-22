/** Hell/Dunkel: gespeicherte Wahl, sonst die Einstellung des Systems. */
const KEY = 'sm_theme'

export function getTheme() {
  try {
    const stored = localStorage.getItem(KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* ignorieren */
  }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* ignorieren */
  }
}

/** Beim Start aufrufen, damit nichts aufblitzt. */
export function initTheme() {
  document.documentElement.dataset.theme = getTheme()
}
