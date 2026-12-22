<script setup>
defineProps({
  side: { type: String, required: true },
  loading: { type: Boolean, default: false },
})
defineEmits(['connect'])
</script>

<template>
  <article class="panel empty" :data-slot="side">
    <p v-if="loading">Lade Daten von Spotify …</p>
    <template v-else>
      <p>Account {{ side }} ist noch nicht verbunden.</p>
      <button type="button" class="btn" :class="side.toLowerCase()" @click="$emit('connect')">
        Account {{ side }} verbinden
      </button>
    </template>
  </article>
</template>
