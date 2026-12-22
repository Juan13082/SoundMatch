<script setup>
/**
 * Zwei Spalten (A | B). Für jeden verbundenen Account wird der Slot-Inhalt gerendert,
 * sonst ein Platzhalter mit "verbinden"-Button.
 *
 * Verwendung:
 *   <SlotPair v-slot="{ side, user }"> <MeineKarte :side="side" :user="user" /> </SlotPair>
 */
import { useSoundMatch } from '@/composables/useSoundMatch'
import EmptyPanel from './EmptyPanel.vue'

const { SLOTS, users, state, login } = useSoundMatch()
</script>

<template>
  <div class="pair">
    <template v-for="side in SLOTS" :key="side">
      <slot v-if="users[side]" :side="side" :user="users[side]" />
      <EmptyPanel v-else :side="side" :loading="state.loading[side]" @connect="login(side)" />
    </template>
  </div>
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
@media (max-width: 720px) {
  .pair {
    grid-template-columns: 1fr;
  }
}
</style>
