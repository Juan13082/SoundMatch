<script setup>
import { useSoundMatch } from '@/composables/useSoundMatch'
import ThemeToggle from './ThemeToggle.vue'

const { SLOTS, users, state, login, disconnect } = useSoundMatch()

const accent = (side) => `var(--${side.toLowerCase()})`
</script>

<template>
  <header class="topbar">
    <div class="wrap topbar-inner">
      <a class="brand" href="#" aria-label="SoundMatch">
        <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="3" y="12" width="4" height="8" rx="2" class="bm-a" />
          <rect x="9.5" y="7" width="4" height="18" rx="2" class="bm-a" />
          <rect x="18.5" y="7" width="4" height="18" rx="2" class="bm-b" />
          <rect x="25" y="12" width="4" height="8" rx="2" class="bm-b" />
        </svg>
        <span>SoundMatch</span>
      </a>

      <div class="slots">
        <template v-for="side in SLOTS" :key="side">
          <div v-if="users[side]" class="conn on" :data-slot="side" :style="{ '--c': accent(side) }">
            <span class="tag">{{ side }}</span>
            <span class="conn-name">{{ users[side].name }}</span>
            <button
              type="button"
              class="x"
              :aria-label="`Account ${side} trennen`"
              title="Trennen"
              @click="disconnect(side)"
            >
              ×
            </button>
          </div>
          <button v-else type="button" class="conn" :data-slot="side" :style="{ '--c': accent(side) }" @click="login(side)">
            <span class="tag">{{ side }}</span>
            {{ state.loading[side] ? 'Lädt …' : 'Verbinden' }}
          </button>
        </template>
        <ThemeToggle />
      </div>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: env(safe-area-inset-top, 0px);
  z-index: 20;
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-block: 12px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font: 800 20px/1 var(--font-display);
  letter-spacing: -0.02em;
  color: var(--fg);
  text-decoration: none;
}
.brand-mark {
  width: 28px;
  height: 28px;
}
.bm-a {
  fill: var(--a);
}
.bm-b {
  fill: var(--b);
}

.slots {
  display: flex;
  gap: 8px;
  min-width: 0;
}
.conn {
  --c: var(--a);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  padding: 5px 14px 5px 5px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  transition: border-color 0.15s, background 0.15s;
}
button.conn:hover {
  border-color: var(--c);
  background: var(--raised);
}
.tag {
  flex: none;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--c);
  color: #06120a;
  font: 800 12px/1 var(--font-display);
}
.conn[data-slot='B'] .tag {
  color: var(--b-ink);
}
.conn-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.conn.on {
  padding-right: 6px;
}
.x {
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 16px;
  line-height: 1;
}
.x:hover {
  background: var(--raised);
  color: var(--fg);
}

@media (max-width: 720px) {
  .topbar-inner {
    flex-wrap: wrap;
    row-gap: 10px;
  }
  .slots {
    flex: 1 1 100%;
  }
  .slots > :last-child {
    margin-left: auto;
  }
  .conn {
    flex: 1 1 0;
  }
}
</style>
