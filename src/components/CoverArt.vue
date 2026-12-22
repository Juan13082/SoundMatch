<script setup>
import { computed } from 'vue'
import { hue } from '@/utils/format'

const props = defineProps({
  url: { type: String, default: null },
  label: { type: String, default: '' },
  /** '' (quadratisch), 'round' (Künstler) oder 'big' (grosses Cover) */
  variant: { type: String, default: '' },
})

const letter = computed(() => (props.label || '?').trim().charAt(0).toUpperCase())
</script>

<template>
  <img
    v-if="url"
    class="cover"
    :class="variant"
    :src="url"
    alt=""
    loading="lazy"
    referrerpolicy="no-referrer"
  />
  <div v-else class="cover ph" :class="variant" :style="{ '--h': hue(label) }">{{ letter }}</div>
</template>
