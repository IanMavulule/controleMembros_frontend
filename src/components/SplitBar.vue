<script setup>
import { computed } from 'vue'

/** Barra de proporção (ex.: membros vs visitantes) com legenda. */
const props = defineProps({
  parts: { type: Array, required: true }, // [{ label, value, color }]
})

const total = computed(() => props.parts.reduce((sum, part) => sum + (Number(part.value) || 0), 0))
const percent = (value) => (total.value ? Math.round((value / total.value) * 100) : 0)
</script>

<template>
  <div>
    <div class="bar">
      <span
        v-for="part in parts"
        :key="part.label"
        :style="{ width: `${percent(part.value)}%`, background: part.color }"
        :title="`${part.label}: ${part.value}`"
      />
    </div>
    <div class="legend">
      <span v-for="part in parts" :key="part.label">
        <i :style="{ background: part.color }" />
        {{ part.label }} <strong>{{ part.value }}</strong>
        <span class="faint">({{ percent(part.value) }}%)</span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  height: 12px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--c-muted-bg);
}
.bar span { height: 100%; transition: width 0.4s ease; }
.legend { display: flex; flex-wrap: wrap; gap: 6px 18px; margin-top: 10px; font-size: 0.86rem; color: var(--c-text-soft); }
.legend i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 4px; }
.legend strong { color: var(--c-text); }
</style>
