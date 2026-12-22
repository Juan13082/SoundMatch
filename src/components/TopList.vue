<script setup>
import { computed } from 'vue'
import { useSoundMatch } from '@/composables/useSoundMatch'
import CoverArt from './CoverArt.vue'

const props = defineProps({
  side: { type: String, required: true },
  user: { type: Object, required: true },
  /** 'artists' oder 'tracks' */
  kind: { type: String, required: true, validator: (v) => ['artists', 'tracks'].includes(v) },
  limit: { type: Number, default: 5 },
})

const { isShared } = useSoundMatch()
const items = computed(() => props.user[props.kind].slice(0, props.limit))
</script>

<template>
  <article class="panel" :data-slot="side">
    <div class="utag"><i></i><span>{{ user.name }}</span></div>

    <ol v-if="items.length" class="list">
      <li v-for="(item, i) in items" :key="item.id" class="row">
        <span class="rank">{{ i + 1 }}</span>
        <CoverArt :url="item.image" :label="item.name" :variant="kind === 'artists' ? 'round' : ''" />
        <div class="meta">
          <strong :title="item.name">{{ item.name }}</strong>
          <span v-if="kind === 'tracks'" class="sub">{{ item.artist }}</span>
        </div>
        <span v-if="isShared(kind, side, item.id)" class="badge">Beide</span>
      </li>
    </ol>
    <p v-else class="sub">Noch keine Daten. Höre ein paar Songs und lade die Seite neu.</p>
  </article>
</template>
