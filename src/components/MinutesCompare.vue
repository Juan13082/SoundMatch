<script setup>
import { useSoundMatch } from '@/composables/useSoundMatch'
import { fmtNumber } from '@/utils/format'

const { users, minutesShareA, minutesNote } = useSoundMatch()
</script>

<template>
  <div v-if="users.A && users.B" class="panel minutes">
    <div class="mbar">
      <div class="seg a" :style="{ '--w': `${minutesShareA.toFixed(1)}%` }">
        <span class="num">{{ fmtNumber(users.A.minutes) }}</span>
        <span class="name">{{ users.A.name }}</span>
      </div>
      <div class="seg b">
        <span class="num">{{ fmtNumber(users.B.minutes) }}</span>
        <span class="name">{{ users.B.name }}</span>
      </div>
    </div>
    <div class="foot">{{ minutesNote }}</div>
  </div>

  <div v-else class="panel empty">
    <p>Verbinde beide Accounts, um die Minuten zu vergleichen.</p>
  </div>
</template>

<style scoped>
.minutes {
  padding: 0;
  overflow: hidden;
}
.mbar {
  display: flex;
  min-height: 124px;
}
.seg {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  padding: 20px clamp(16px, 3vw, 32px);
  transition: flex-basis 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.seg.a {
  flex: 0 0 var(--w);
  align-items: flex-start;
  background: var(--a);
  color: var(--a-ink);
}
.seg.b {
  flex: 1 1 0;
  align-items: flex-end;
  text-align: right;
  background: var(--b);
  color: var(--b-ink);
}
.num {
  font: 800 clamp(36px, 7vw, 64px) / 1 var(--font-display);
  letter-spacing: -0.04em;
}
.name {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 700;
  opacity: 0.75;
}
.foot {
  padding: 14px 20px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 13.5px;
  text-align: center;
}
</style>
