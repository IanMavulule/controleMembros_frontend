<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import api, { parseError } from '@/services/api'
import { useLookups } from '@/composables/useLookups'
import { useToast } from '@/composables/useToast'
import { trackPendingSave } from '@/composables/usePendingSaves'
import AppIcon from './AppIcon.vue'

/**
 * Campo de zona/bairro que é ao mesmo tempo pesquisa e entrada de texto:
 * - a lista só aparece depois de começar a escrever e mostra as zonas parecidas;
 * - se o nome escrito não existir, é criado como nova zona ao sair do campo (ou com Enter)
 *   e fica disponível na lista para os próximos registos.
 * O nome é comparado como o code do backend (ignora espaços, maiúsculas e acentos).
 */
const props = defineProps({
  modelValue: { type: [Number, String, null], default: null },
  disabled: { type: Boolean, default: false },
  hasError: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const { lookups, load, refresh } = useLookups()
const toast = useToast()

const text = ref('')
const open = ref(false)
const highlighted = ref(-1)
const saving = ref(false)
const error = ref('')

onMounted(() => load('locations'))

/** Mesmo critério do code no backend (Str::slug): "Matola  Rio" → "matola-rio". */
function toCode(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const selected = computed(() =>
  lookups.locations.find((location) => String(location.id) === String(props.modelValue)),
)

// Mostra o nome da zona escolhida (ex.: ao abrir uma pessoa para editar ou ao limpar o formulário).
watch(
  () => [props.modelValue, selected.value],
  ([value, location]) => {
    if (location) {
      text.value = location.name
    } else if ((value === null || value === '') && !open.value && !saving.value) {
      text.value = ''
    }
  },
  { immediate: true },
)

const typedCode = computed(() => toCode(text.value))
const exactMatch = computed(() =>
  typedCode.value ? lookups.locations.find((location) => location.code === typedCode.value) : null,
)
const matches = computed(() => {
  const code = typedCode.value
  return code ? lookups.locations.filter((location) => location.code.includes(code)).slice(0, 8) : []
})
const canCreate = computed(() => Boolean(typedCode.value) && !exactMatch.value)
/** Opções navegáveis por teclado: as zonas encontradas e, no fim, "Adicionar". */
const optionCount = computed(() => matches.value.length + (canCreate.value ? 1 : 0))

function onInput(event) {
  text.value = event.target.value
  error.value = ''
  open.value = true
  highlighted.value = exactMatch.value ? matches.value.indexOf(exactMatch.value) : -1
  emit('update:modelValue', exactMatch.value?.id ?? null)
}

function choose(location) {
  text.value = location.name
  error.value = ''
  open.value = false
  emit('update:modelValue', location.id)
}

function clear() {
  text.value = ''
  error.value = ''
  emit('update:modelValue', null)
}

function create() {
  const name = text.value.trim().replace(/\s+/g, ' ')
  const code = toCode(name)
  if (!code || saving.value) {
    return
  }
  open.value = false
  saving.value = true
  error.value = ''

  const request = (async () => {
    try {
      const { data } = await api.post('/locations', { name })
      await refresh('locations')
      text.value = data.data.name
      emit('update:modelValue', data.data.id)
      toast.success(`Zona / bairro "${data.data.name}" adicionada.`)
    } catch (err) {
      const parsed = parseError(err)
      // Pode ter sido criada entretanto por outro utilizador: actualiza a lista e escolhe-a.
      await refresh('locations').catch(() => {})
      const existing = lookups.locations.find((location) => location.code === code)
      if (existing) {
        choose(existing)
      } else {
        error.value = parsed.fieldErrors.name || parsed.message
      }
    } finally {
      saving.value = false
    }
  })()

  trackPendingSave(request)
}

/** Ao sair do campo: zona existente → selecciona; nome novo → cria; vazio → limpa. */
function commit() {
  open.value = false
  if (!typedCode.value) {
    clear()
  } else if (exactMatch.value) {
    choose(exactMatch.value)
  } else {
    create()
  }
}

function onKeydown(event) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    open.value = Boolean(typedCode.value)
    highlighted.value = Math.min(highlighted.value + 1, optionCount.value - 1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    highlighted.value = Math.max(highlighted.value - 1, 0)
  } else if (event.key === 'Enter') {
    // Enter grava a zona em vez de submeter o formulário inteiro.
    event.preventDefault()
    if (highlighted.value >= 0 && highlighted.value < matches.value.length) {
      choose(matches.value[highlighted.value])
    } else {
      commit()
    }
  } else if (event.key === 'Escape') {
    open.value = false
  }
}
</script>

<template>
  <div class="combo">
    <div class="combo-field">
      <AppIcon name="search" :size="16" class="combo-icon" />
      <input
        class="input"
        :class="{ 'has-error': hasError || error }"
        :value="text"
        :disabled="disabled"
        :readonly="saving"
        placeholder="Procure ou escreva a zona / bairro"
        autocomplete="off"
        maxlength="255"
        role="combobox"
        :aria-expanded="open"
        @input="onInput"
        @blur="commit"
        @keydown="onKeydown"
      />
      <span v-if="saving" class="spinner" aria-hidden="true" />
      <button v-else-if="text && !disabled" type="button" class="clear" title="Limpar" @mousedown.prevent="clear">
        <AppIcon name="close" :size="14" />
      </button>
    </div>

    <div v-if="open && !disabled && optionCount" class="dropdown" role="listbox">
      <button
        v-for="(location, index) in matches"
        :key="location.id"
        type="button"
        class="option"
        :class="{ active: index === highlighted, current: location.id === selected?.id }"
        role="option"
        @mouseenter="highlighted = index"
        @mousedown.prevent="choose(location)"
      >
        <AppIcon name="map" :size="15" />
        {{ location.name }}
      </button>
      <button
        v-if="canCreate"
        type="button"
        class="option option-add"
        :class="{ active: highlighted === matches.length }"
        role="option"
        @mouseenter="highlighted = matches.length"
        @mousedown.prevent="create"
      >
        <AppIcon name="plus" :size="15" />
        Adicionar "{{ text.trim() }}" como nova zona / bairro
      </button>
    </div>

    <span v-if="error" class="combo-error">{{ error }}</span>
  </div>
</template>

<style scoped>
.combo { position: relative; }
.combo-field { position: relative; }
.combo-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--c-text-faint);
  pointer-events: none;
}
.combo-field .input { padding-left: 40px; padding-right: 40px; }
.clear {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--c-text-faint);
  cursor: pointer;
}
.clear:hover { background: var(--c-border); color: var(--c-text); }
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
  background: #fff;
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  z-index: 20;
  padding: 6px;
  max-height: 280px;
  overflow-y: auto;
}
.option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  text-align: left;
  font: inherit;
  font-size: 0.92rem;
  color: var(--c-text);
  cursor: pointer;
}
.option :deep(svg) { color: var(--c-text-faint); flex: none; }
.option.active { background: var(--c-muted-bg); }
.option.current { font-weight: 600; }
.option-add { color: var(--c-red); font-weight: 600; }
.option-add :deep(svg) { color: var(--c-red); }
.option + .option-add { margin-top: 4px; border-top: 1px solid var(--c-border); border-radius: 0 0 var(--radius-sm) var(--radius-sm); }
.combo-error { display: block; margin-top: 6px; font-size: 0.8rem; color: var(--c-red); }
</style>
