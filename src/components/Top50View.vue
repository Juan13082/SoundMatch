<script setup>
import { computed } from 'vue'
import { useSoundMatch } from '@/composables/useSoundMatch'
import Top50Lists from './Top50Lists.vue'
import EvolutionPanel from './EvolutionPanel.vue'

const { state, top50Data, setTop50Range, login } = useSoundMatch()

const RANGES = [
  { id: 'short', label: '4 Wochen', text: 'Die letzten 4 Wochen.' },
  { id: 'medium', label: '6 Monate', text: 'Die letzten 6 Monate.' },
  { id: 'long', label: '12 Monate', text: 'Die letzten rund 12 Monate.' },
]
const current = computed(() => RANGES.find((r) => r.id === state.top50.range) || RANGES[2])
const busy = computed(() => state.top50.loading || state.loading.A || state.loading.B)
</script>

<template>
  <section class="top50-view" aria-label="Top 50">
    <div class="range">
      <div class="seg" role="group" aria-label="Zeitraum">
        <button
          v-for="r in RANGES"
          :key="r.id"
          type="button"
          class="opt"
          :class="{ on: state.top50.range === r.id }"
          :aria-pressed="state.top50.range === r.id"
          @click="setTop50Range(r.id)"
        >
          {{ r.label }}
        </button>
      </div>
      <p v-if="busy" class="note">Lade Daten …</p>
    </div>

    <Top50Lists
      v-if="top50Data"
      :key="state.top50.range"
      :data="top50Data"
      :preview="50"
      title="Meine Top 50"
      :hint="current.text"
    />

    <div v-else-if="!busy" class="gate panel">
      <h2>Deine Top 50</h2>
      <p>Verbinde deinen Spotify-Account und sieh deine 50 meistgehörten Sänger und Lieder.</p>
      <div class="actions">
        <button type="button" class="btn a" @click="login('A')">Mit Spotify verbinden</button>
      </div>
    </div>

    <EvolutionPanel />
  </section>
</template>

<style scoped>
.range {
  margin-top: 28px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
}
.seg {
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--line);
}
.opt {
  padding: 7px 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  font-weight: 700;
}
.opt:hover {
  color: var(--fg);
}
.opt.on {
  background: var(--fg);
  color: var(--bg);
}
.note {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}
.gate {
  margin-top: 24px;
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 48px 24px;
  text-align: center;
}
h2 {
  margin: 0;
  font: 800 28px/1.15 var(--font-display);
  letter-spacing: -0.02em;
}
p {
  margin: 0;
  max-width: 46ch;
  color: var(--muted);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 8px;
}
</style>
