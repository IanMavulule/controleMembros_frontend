<script setup>
import { computed, ref } from 'vue'
import AppIcon from './AppIcon.vue'

/**
 * Lista com pesquisa e caixas de selecção, para escolher vários itens (ids).
 */
const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  options: { type: Array, default: () => [] }, // [{ id, label, sub }]
  placeholder: { type: String, default: 'Procurar…' },
  emptyText: { type: String, default: 'Sem opções.' },
})
const emit = defineEmits(['update:modelValue'])

const search = ref('')
const normalize = (text) => String(text ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const visible = computed(() => {
  const term = normalize(search.value)
  return props.options.filter((option) => !term || normalize(`${option.label} ${option.sub ?? ''}`).includes(term))
})
const selectedSet = computed(() => new Set(props.modelValue))

function toggle(id) {
  const next = new Set(props.modelValue)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  emit('update:modelValue', [...next])
}
</script>

<template>
  <div class="picker">
    <div class="picker-head">
      <div class="search-input" style="flex: 1">
        <AppIcon name="search" :size="15" />
        <input v-model="search" class="input" :placeholder="placeholder" />
      </div>
      <span class="faint">{{ modelValue.length }} seleccionado(s)</span>
    </div>
    <div class="picker-list">
      <p v-if="!visible.length" class="faint" style="padding: 10px; margin: 0">{{ emptyText }}</p>
      <label v-for="option in visible" :key="option.id" class="picker-item" :class="{ selected: selectedSet.has(option.id) }">
        <input type="checkbox" :checked="selectedSet.has(option.id)" @change="toggle(option.id)" />
        <span class="picker-text">
          <strong>{{ option.label }}</strong>
          <span v-if="option.sub">{{ option.sub }}</span>
        </span>
      </label>
    </div>
  </div>
</template>

<style scoped>
.picker { border: 1px solid var(--c-border); border-radius: var(--radius); overflow: hidden; }
.picker-head { display: flex; align-items: center; gap: 10px; padding: 8px; border-bottom: 1px solid var(--c-border); background: #fafbfc; }
.picker-head .input { padding-top: 8px; padding-bottom: 8px; }
.picker-list { max-height: 220px; overflow-y: auto; padding: 4px; }
.picker-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.picker-item:hover { background: var(--c-muted-bg); }
.picker-item.selected { background: var(--c-green-soft); }
.picker-item input { width: 17px; height: 17px; accent-color: var(--c-black); flex-shrink: 0; }
.picker-text { display: flex; flex-direction: column; min-width: 0; }
.picker-text strong { font-size: 0.9rem; font-weight: 500; }
.picker-text span { font-size: 0.78rem; color: var(--c-text-faint); }
</style>
