<script setup>
defineProps({
  id: { type: String, required: true },
  title: { type: String, required: true },
  hint: { type: String, default: '' },
})
</script>

<template>
  <section class="section" :aria-labelledby="`h-${id}`">
    <div class="section-head">
      <h2 :id="`h-${id}`">{{ title }}</h2>
      <p v-if="hint">{{ hint }}</p>
    </div>
    <slot />
  </section>
</template>

<style scoped>
.section {
  margin-top: 44px;
}
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 16px;
  margin-bottom: 16px;
}
h2 {
  margin: 0;
  font: 800 24px/1.2 var(--font-display);
  letter-spacing: -0.02em;
  text-wrap: balance;
}
p {
  margin: 0;
  color: var(--muted);
  font-size: 13.5px;
}
</style>
