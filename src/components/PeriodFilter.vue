<script setup>
import { periodPresets } from '@/composables/usePeriodFilter'

defineProps({
  period: { type: String, required: true },
  dateFrom: { type: String, default: '' },
  dateTo: { type: String, default: '' },
})
const emit = defineEmits(['period', 'range'])
</script>

<template>
  <div class="period">
    <select class="select" :value="period" aria-label="Período" @change="emit('period', $event.target.value)">
      <option v-for="preset in periodPresets" :key="preset.key" :value="preset.key">{{ preset.label }}</option>
    </select>
    <template v-if="period === 'custom'">
      <input
        type="date"
        class="input"
        :value="dateFrom"
        aria-label="Desde"
        @change="emit('range', { date_from: $event.target.value, date_to: dateTo })"
      />
      <span class="faint">até</span>
      <input
        type="date"
        class="input"
        :value="dateTo"
        aria-label="Até"
        @change="emit('range', { date_from: dateFrom, date_to: $event.target.value })"
      />
    </template>
  </div>
</template>

<style scoped>
.period { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.period .select { width: auto; min-width: 170px; }
.period .input { width: auto; }
@media (max-width: 640px) {
  .period { width: 100%; }
  .period .select, .period .input { flex: 1; min-width: 0; }
}
</style>
