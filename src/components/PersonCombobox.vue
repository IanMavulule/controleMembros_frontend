<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import api from '@/services/api'
import { formatPhone, initials } from '@/utils/format'

/**
 * Campo de nome com sugestões: enquanto se escreve, procura pessoas com nome
 * parecido, com ou sem número de celular. A pessoa escolhida é identificada pelo id,
 * por isso quem não tem número também é reaproveitado em vez de ser criado de novo.
 * Escolher uma emite "select" com a pessoa completa.
 */
const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Comece a escrever o nome…' },
  hasError: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  /** Filtros extra da pesquisa (ex.: { gender: 'male' }). */
  params: { type: Object, default: () => ({}) },
  /** Mensagem quando ninguém corresponde; vazia, a lista simplesmente não abre. */
  emptyText: { type: String, default: '' },
  title: { type: String, default: 'Pessoas já registadas com nome parecido' },
})
const emit = defineEmits(['update:modelValue', 'select'])

const open = ref(false)
const loading = ref(false)
const results = ref([])
const highlighted = ref(-1)
const root = ref(null)
let timer = null
let requestId = 0

function onInput(event) {
  emit('update:modelValue', event.target.value)
  open.value = true
  schedule(event.target.value)
}

function schedule(term) {
  clearTimeout(timer)
  const query = term.trim()
  if (query.length < 2) {
    results.value = []
    loading.value = false
    return
  }
  loading.value = true
  timer = setTimeout(() => search(query), 280)
}

async function search(query) {
  const current = ++requestId
  try {
    const { data } = await api.get('/people', { params: { ...props.params, search: query, per_page: 8 } })
    if (current !== requestId) return
    results.value = data.data
    highlighted.value = results.value.length ? 0 : -1
  } catch {
    if (current === requestId) results.value = []
  } finally {
    if (current === requestId) loading.value = false
  }
}

function choose(person) {
  emit('select', person)
  open.value = false
  results.value = []
}

function onKeydown(event) {
  if (!open.value || !results.value.length) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    highlighted.value = (highlighted.value + 1) % results.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    highlighted.value = (highlighted.value - 1 + results.value.length) % results.value.length
  } else if (event.key === 'Enter' && highlighted.value >= 0) {
    event.preventDefault()
    choose(results.value[highlighted.value])
  } else if (event.key === 'Escape') {
    open.value = false
  }
}

function onClickOutside(event) {
  if (root.value && !root.value.contains(event.target)) open.value = false
}
document.addEventListener('mousedown', onClickOutside)
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onClickOutside)
  clearTimeout(timer)
})

watch(
  () => props.modelValue,
  (value) => {
    if (!value) results.value = []
  },
)
</script>

<template>
  <div ref="root" class="combo">
    <input
      class="input"
      :class="{ 'has-error': hasError }"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      autocomplete="off"
      role="combobox"
      :aria-expanded="open"
      @input="onInput"
      @focus="open = modelValue.trim().length >= 2"
      @keydown="onKeydown"
    />
    <span v-if="loading" class="spinner" aria-hidden="true" />

    <!-- Só aparece quando há pessoas parecidas; sem resultados, o formulário segue normalmente. -->
    <div v-if="open && modelValue.trim().length >= 2 && !loading && (results.length || emptyText)" class="dropdown" role="listbox">
      <p v-if="results.length" class="dropdown-title">{{ title }}</p>
      <p v-else class="dropdown-empty">{{ emptyText }}</p>
      <button
        v-for="(person, index) in results"
        :key="person.id"
        type="button"
        class="option"
        :class="{ active: index === highlighted }"
        role="option"
        @mouseenter="highlighted = index"
        @click="choose(person)"
      >
        <span class="avatar">{{ initials(person.name) }}</span>
        <span class="option-main">
          <strong>{{ person.full_name }}</strong>
          <span>{{ formatPhone(person.phone) }} · {{ person.class_group?.name ?? 'Sem turma' }}</span>
        </span>
        <span class="badge" :class="`badge-${person.type}`">
          {{ person.type_label }}
        </span>
      </button>
      <slot name="footer" />
    </div>
  </div>
</template>

<style scoped>
.combo { position: relative; }
.spinner {
  position: absolute;
  right: 14px;
  top: 50%;
  width: 16px;
  height: 16px;
  margin-top: -8px;
  border: 2px solid var(--c-border);
  border-top-color: var(--c-text);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  min-width: 280px;
  background: #fff;
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  z-index: 20;
  padding: 6px;
  max-height: 320px;
  overflow-y: auto;
}
.dropdown-title {
  margin: 4px 8px 6px;
  font-size: 0.74rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--c-text-faint);
}
.dropdown-empty { margin: 8px; font-size: 0.86rem; color: var(--c-text-soft); }
.option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.option.active { background: var(--c-muted-bg); }
.avatar {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--c-field);
  display: grid;
  place-items: center;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--c-text-soft);
}
.option-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.option-main strong { font-size: 0.9rem; }
.option-main span { font-size: 0.78rem; color: var(--c-text-faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
