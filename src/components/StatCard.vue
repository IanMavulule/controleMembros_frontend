<script setup>
import AppIcon from './AppIcon.vue'

defineProps({
  label: { type: String, required: true },
  value: { type: [Number, String], default: 0 },
  hint: { type: String, default: '' },
  icon: { type: String, default: '' },
  tone: { type: String, default: 'dark' },
  loading: { type: Boolean, default: false },
})
</script>

<template>
  <div class="stat card" :class="`tone-${tone}`">
    <span v-if="icon" class="stat-icon"><AppIcon :name="icon" /></span>
    <div class="stat-body">
      <span class="stat-label">{{ label }}</span>
      <div v-if="loading" class="skeleton" style="width: 56px; height: 26px; margin-top: 4px" />
      <strong v-else class="stat-value">{{ value }}</strong>
      <span v-if="hint && !loading" class="stat-hint">{{ hint }}</span>
    </div>
  </div>
</template>

<style scoped>
.stat { display: flex; align-items: flex-start; gap: 14px; padding: 18px; }
.stat-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.tone-green .stat-icon { background: var(--c-green-soft); color: var(--c-green); }
.tone-yellow .stat-icon { background: var(--c-yellow-soft); color: #8a6d00; }
.tone-red .stat-icon { background: var(--c-red-soft); color: var(--c-red); }
.tone-dark .stat-icon { background: var(--c-muted-bg); color: var(--c-text); }
.tone-blue .stat-icon { background: var(--c-blue-soft); color: var(--c-blue); }
.stat-body { display: flex; flex-direction: column; min-width: 0; }
.stat-label { font-size: 0.84rem; color: var(--c-text-soft); }
.stat-value { font-size: 1.65rem; line-height: 1.2; letter-spacing: -0.01em; }
.stat-hint { font-size: 0.78rem; color: var(--c-text-faint); }
@media (max-width: 480px) {
  .stat { padding: 14px; gap: 10px; }
  .stat-icon { width: 34px; height: 34px; }
  .stat-value { font-size: 1.3rem; }
}
</style>
