<script setup>
import AppIcon from './AppIcon.vue'

defineProps({
  icon: { type: String, default: 'search' },
  title: { type: String, required: true },
  text: { type: String, default: '' },
})
</script>

<template>
  <div class="empty">
    <div class="empty-icon"><AppIcon :name="icon" :size="22" /></div>
    <strong>{{ title }}</strong>
    <span v-if="text">{{ text }}</span>
    <div v-if="$slots.default" style="margin-top: 16px"><slot /></div>
  </div>
</template>

<style scoped>
.empty-icon {
  width: 48px;
  height: 48px;
  margin: 0 auto 12px;
  border-radius: 50%;
  background: var(--c-muted-bg);
  display: grid;
  place-items: center;
  color: var(--c-text-soft);
}
</style>
