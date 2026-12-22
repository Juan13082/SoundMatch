<script setup>
/** Zusätzliche Abschnitte im Vergleich: Jahrzehnte und Entdecken (A und B, Top 50 der letzten 12 Monate). */
import { computed, watchEffect } from 'vue'
import { useProfiles } from '@/composables/useProfiles'
import { decadeCompare, discover } from '@/utils/analysis'
import CoverArt from './CoverArt.vue'
import SectionBlock from './SectionBlock.vue'

const { ensure, peopleFor, connectedSlots } = useProfiles()

watchEffect(() => {
  ensure(['A', 'B'].filter((s) => connectedSlots.value.includes(s)), ['long'])
})

const people = computed(() => peopleFor('long'))
const A = computed(() => people.value.find((p) => p.slot === 'A') || null)
const B = computed(() => people.value.find((p) => p.slot === 'B') || null)
const ready = computed(() => Boolean(A.value && B.value))

const decades = computed(() => (ready.value ? decadeCompare(A.value.user, B.value.user) : []))
const maxDecade = computed(() => Math.max(...decades.value.flatMap((r) => [r.a, r.b]), 1))
const forA = computed(() => (ready.value ? discover(B.value.user, A.value.user, 6) : []))
const forB = computed(() => (ready.value ? discover(A.value.user, B.value.user, 6) : []))
const pct = (v) => (v ? `${Math.max(1, Math.round(v))}%` : '–')
</script>

<template>
  <template v-if="ready">
    <SectionBlock id="decades" title="Jahrzehnte" hint="Aus welcher Zeit stammen eure Top-50-Songs? Anteil nach Erscheinungsjahr des Albums.">
      <div class="panel chart">
        <div class="legend">
          <span class="la">{{ A.name }}</span>
          <span class="lb">{{ B.name }}</span>
        </div>
        <div v-for="r in decades" :key="r.decade" class="grow">
          <div class="cell a" :class="{ none: !r.a }">
            <span class="val">{{ pct(r.a) }}</span>
            <span class="fill" :style="{ '--w': (r.a / maxDecade).toFixed(3) }"></span>
          </div>
          <div class="label">{{ r.decade }}er</div>
          <div class="cell b" :class="{ none: !r.b }">
            <span class="fill" :style="{ '--w': (r.b / maxDecade).toFixed(3) }"></span>
            <span class="val">{{ pct(r.b) }}</span>
          </div>
        </div>
        <p v-if="!decades.length" class="sub">Von diesen Songs ist kein Erscheinungsjahr bekannt.</p>
      </div>
    </SectionBlock>

    <SectionBlock id="discover" title="Entdecken" hint="Künstler aus der Top 50 des anderen, die bei dir fehlen.">
      <div class="pair">
        <article v-for="d in [{ to: A, list: forA, from: B }, { to: B, list: forB, from: A }]" :key="d.to.slot" class="panel" :data-slot="d.to.slot">
          <div class="utag"><i></i><span>Für {{ d.to.name }}, von {{ d.from.name }}</span></div>
          <ol v-if="d.list.length" class="list">
            <li v-for="(a, i) in d.list" :key="a.id" class="row">
              <span class="rank">{{ i + 1 }}</span>
              <CoverArt :url="a.image" :label="a.name" variant="round" />
              <div class="meta">
                <strong :title="a.name">{{ a.name }}</strong>
                <span v-if="a.genres.length" class="sub cap">{{ a.genres[0] }}</span>
              </div>
            </li>
          </ol>
          <p v-else class="sub">Ihr kennt schon alle Künstler des anderen.</p>
        </article>
      </div>
    </SectionBlock>
  </template>
</template>

<style scoped>
.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.pair > * {
  min-width: 0;
}
.cap {
  text-transform: capitalize;
}
.chart {
  padding: 20px;
}
.legend {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}
.legend span::before {
  content: '';
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 8px;
}
.la::before {
  background: var(--a);
}
.lb::before {
  background: var(--b);
}
.grow {
  display: grid;
  grid-template-columns: 1fr 64px 1fr;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
}
.label {
  text-align: center;
  font-size: 13.5px;
  font-weight: 700;
}
.cell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.cell.a {
  justify-content: flex-end;
}
.val {
  flex: none;
  width: 2.6em;
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}
.cell.a .val {
  text-align: right;
}
.fill {
  flex: none;
  height: 14px;
  min-width: 4px;
  border-radius: 99px;
  width: calc((100% - 2.6em - 8px) * var(--w, 0));
}
.cell.a .fill {
  background: var(--a);
}
.cell.b .fill {
  background: var(--b);
}
.cell.none .fill {
  background: var(--raised);
}
@media (max-width: 720px) {
  .pair {
    grid-template-columns: 1fr;
  }
}
</style>
