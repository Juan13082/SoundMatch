<script setup>
import { useSoundMatch } from '@/composables/useSoundMatch'
import { fmtPercent } from '@/utils/format'

const { users, genreRows, genreMax } = useSoundMatch()

const ratio = (value) => (value / genreMax.value).toFixed(3)
</script>

<template>
  <div class="panel chart">
    <div class="legend">
      <span class="la">{{ users.A ? users.A.name : 'Account A' }}</span>
      <span class="lb">{{ users.B ? users.B.name : 'Account B' }}</span>
    </div>

    <div v-for="row in genreRows" :key="row.name" class="row-g">
      <div class="cell a" :class="{ none: !row.a }">
        <span class="val">{{ fmtPercent(row.a) }}</span>
        <span class="fill" :style="{ '--w': ratio(row.a) }"></span>
      </div>
      <div class="label">{{ row.name }}</div>
      <div class="cell b" :class="{ none: !row.b }">
        <span class="fill" :style="{ '--w': ratio(row.b) }"></span>
        <span class="val">{{ fmtPercent(row.b) }}</span>
      </div>
    </div>

    <p v-if="!genreRows.length" class="sub">Für diese Künstler hat Spotify keine Genres hinterlegt.</p>
  </div>
</template>

<style scoped>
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

.row-g {
  display: grid;
  grid-template-columns: 1fr minmax(110px, 170px) 1fr;
  align-items: center;
  gap: 12px;
  padding: 7px 0;
}
.label {
  text-align: center;
  font-size: 13.5px;
  font-weight: 600;
  text-transform: capitalize;
  line-height: 1.25;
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
.cell.b {
  justify-content: flex-start;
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
  .row-g {
    grid-template-columns: 1fr 1fr;
    grid-template-areas:
      'label label'
      'a b';
    gap: 6px 10px;
  }
  .label {
    grid-area: label;
    text-align: left;
  }
  .cell.a {
    grid-area: a;
  }
  .cell.b {
    grid-area: b;
  }
}
</style>
