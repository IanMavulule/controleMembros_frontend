<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import api, { parseError } from '@/services/api'
import { useLookups } from '@/composables/useLookups'
import { useToast } from '@/composables/useToast'
import AppIcon from './AppIcon.vue'

/**
 * Escolha do local em dois passos: primeiro a província, depois o local dessa província.
 * Permite criar um local novo sem sair do formulário; se já existir um equivalente
 * (mesmo nome ignorando espaços, maiúsculas e acentos), escolhe o existente.
 */
const props = defineProps({
  modelValue: { type: [Number, String, null], default: null },
  disabled: { type: Boolean, default: false },
  hasError: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const { lookups, load, refresh } = useLookups()
const toast = useToast()
const provinceId = ref('')

onMounted(() => load('provinces', 'locations'))

const locationsOfProvince = computed(() =>
  lookups.locations.filter((location) => String(location.province_id) === String(provinceId.value)),
)
const provinceName = computed(
  () => lookups.provinces.find((province) => String(province.id) === String(provinceId.value))?.name ?? '',
)

watch(
  () => [props.modelValue, lookups.locations.length],
  () => {
    const current = lookups.locations.find((location) => String(location.id) === String(props.modelValue))
    if (current) provinceId.value = String(current.province_id)
  },
  { immediate: true },
)

function onProvinceChange() {
  emit('update:modelValue', null)
  cancelAdd()
}

/* ---------------------------- Novo local ---------------------------- */
const adding = ref(false)
const newName = ref('')
const addError = ref('')
const saving = ref(false)
const nameInput = ref(null)

/** Mesmo critério do code no backend (Str::slug): "Matola  Rio" → "matola-rio". */
function toCode(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function startAdd() {
  adding.value = true
  newName.value = ''
  addError.value = ''
  await nextTick()
  nameInput.value?.focus()
}

function cancelAdd() {
  adding.value = false
  newName.value = ''
  addError.value = ''
}

function selectExisting(code) {
  const existing = locationsOfProvince.value.find((location) => location.code === code)
  if (!existing) return false
  emit('update:modelValue', existing.id)
  toast.info(`"${existing.name}" já existia e foi seleccionado.`)
  cancelAdd()
  return true
}

async function addLocation() {
  const name = newName.value.trim()
  const code = toCode(name)
  if (!code) {
    addError.value = 'Escreva o nome do local.'
    return
  }
  if (selectExisting(code)) return

  saving.value = true
  addError.value = ''
  try {
    const { data } = await api.post('/locations', { province_id: Number(provinceId.value), name })
    await refresh('locations')
    emit('update:modelValue', data.data.id)
    toast.success(`Local "${data.data.name}" adicionado.`)
    cancelAdd()
  } catch (error) {
    const parsed = parseError(error)
    // Outro utilizador pode tê-lo criado entretanto: actualiza a lista e escolhe-o.
    if (parsed.fieldErrors.name) {
      await refresh('locations')
      if (selectExisting(code)) return
    }
    addError.value = parsed.fieldErrors.name || parsed.fieldErrors.province_id || parsed.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <div class="location-select">
      <select v-model="provinceId" class="select" :disabled="disabled" @change="onProvinceChange">
        <option value="">Província…</option>
        <option v-for="province in lookups.provinces" :key="province.id" :value="String(province.id)">
          {{ province.name }}
        </option>
      </select>
      <select
        class="select"
        :class="{ 'has-error': hasError }"
        :value="modelValue ?? ''"
        :disabled="disabled || !provinceId"
        @change="emit('update:modelValue', $event.target.value ? Number($event.target.value) : null)"
      >
        <option value="">{{ provinceId && !locationsOfProvince.length ? 'Sem locais nesta província' : 'Local / bairro…' }}</option>
        <option v-for="location in locationsOfProvince" :key="location.id" :value="location.id">
          {{ location.name }}
        </option>
      </select>
    </div>

    <template v-if="!disabled">
      <div v-if="adding" class="add-box">
        <p class="add-title">Novo local em {{ provinceName }}</p>
        <div class="add-row">
          <input
            ref="nameInput"
            v-model="newName"
            class="input"
            :class="{ 'has-error': addError }"
            placeholder="Ex.: Matola Rio"
            maxlength="255"
            @keydown.enter.prevent="addLocation"
            @keydown.esc.prevent="cancelAdd"
          />
          <button type="button" class="btn btn-primary" :disabled="saving" @click="addLocation">
            {{ saving ? 'A adicionar…' : 'Adicionar' }}
          </button>
          <button type="button" class="btn btn-ghost" :disabled="saving" @click="cancelAdd">Cancelar</button>
        </div>
        <span v-if="addError" class="add-error">{{ addError }}</span>
      </div>
      <button
        v-else
        type="button"
        class="add-link"
        :disabled="!provinceId"
        :title="provinceId ? '' : 'Escolha primeiro a província'"
        @click="startAdd"
      >
        <AppIcon name="plus" :size="14" />
        {{ provinceId ? 'Novo local nesta província' : 'Escolha a província para adicionar um local' }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.location-select { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.add-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 8px;
  padding: 2px 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--c-red);
  cursor: pointer;
}
.add-link:disabled { color: var(--c-text-faint); font-weight: 500; cursor: default; }
.add-link:not(:disabled):hover { text-decoration: underline; }
.add-box {
  margin-top: 10px;
  padding: 12px;
  border: 1px dashed var(--c-border);
  border-radius: var(--radius);
  background: #fafbfc;
}
.add-title { margin: 0 0 8px; font-size: 0.82rem; font-weight: 600; color: var(--c-text-soft); }
.add-row { display: flex; gap: 8px; }
.add-row .input { flex: 1; min-width: 0; background: #fff; }
.add-error { display: block; margin-top: 6px; font-size: 0.8rem; color: var(--c-red); }
@media (max-width: 640px) {
  .location-select { grid-template-columns: 1fr; }
  .add-row { flex-wrap: wrap; }
  .add-row .input { flex-basis: 100%; }
  .add-row .btn { flex: 1; }
}
</style>
