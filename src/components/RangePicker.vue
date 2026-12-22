<script setup>
import { useSoundMatch } from '@/composables/useSoundMatch'

const { state, RANGES, rangeInfo, setRange } = useSoundMatch()
</script>

<template>
  <div class="range">
    <div class="seg" role="group" aria-label="Zeitraum für Genres, Künstler und Tracks">
      <button
        v-for="r in RANGES"
        :key="r.id"
        type="button"
        class="opt"
        :class="{ on: state.range === r.id }"
        :aria-pressed="state.range === r.id"
        :disabled="state.rangeLoading"
        @click="setRange(r.id)"
      >
        {{ r.label }}
      </button>
    </div>
    <p v-if="state.rangeLoading" class="note">Lade Daten …</p>
    <p v-else-if="rangeInfo.approx" class="note">
      Spotify hat keine 7-Tage-Liste. Das ist eine Näherung aus euren zuletzt gespielten Songs (höchstens 50).
    </p>
  </div>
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
  flex-wrap: wrap;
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
  transition: background 0.15s, color 0.15s;
}
.opt:hover:not(:disabled) {
  color: var(--fg);
}
.opt.on {
  background: var(--fg);
  color: var(--bg);
}
.opt:disabled {
  cursor: progress;
}
.note {
  margin: 0;
  flex: 1 1 260px;
  min-width: 0;
  color: var(--muted);
  font-size: 13px;
}
</style>
