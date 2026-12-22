<script setup>
import { useSoundMatch } from '@/composables/useSoundMatch'

const { state, setView } = useSoundMatch()

const TABS = [
  { id: 'compare', label: 'Vergleich' },
  { id: 'top50', label: 'Top 50' },
]
</script>

<template>
  <nav class="tabs" aria-label="Ansicht">
    <button
      v-for="tab in TABS"
      :key="tab.id"
      type="button"
      class="tab"
      :class="{ on: state.view === tab.id }"
      :aria-current="state.view === tab.id ? 'page' : undefined"
      @click="setView(tab.id)"
    >
      {{ tab.label }}
    </button>
  </nav>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 4px;
  margin-top: 18px;
  padding: 4px;
  width: fit-content;
  max-width: 100%;
  overflow-x: auto;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--line);
  scrollbar-width: none;
}
.tabs::-webkit-scrollbar {
  display: none;
}
.tab {
  flex: none;
  padding: 8px 16px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 13.5px;
  font-weight: 700;
  transition: background 0.15s, color 0.15s;
}
.tab:hover {
  color: var(--fg);
}
.tab.on {
  background: var(--fg);
  color: var(--bg);
}
</style>
