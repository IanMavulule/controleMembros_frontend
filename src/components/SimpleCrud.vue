<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import api, { parseError } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import AppIcon from './AppIcon.vue'
import AppModal from './AppModal.vue'
import EmptyState from './EmptyState.vue'
import FormField from './FormField.vue'

/**
 * CRUD para entidades só com nome (o code é gerado no backend).
 * Lista sem paginação, com pesquisa local.
 */
const props = defineProps({
  endpoint: { type: String, required: true },
  singular: { type: String, required: true },
  icon: { type: String, default: 'layers' },
  countKey: { type: String, default: '' },
  countLabel: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  params: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['changed'])

const toast = useToast()
const { confirm } = useConfirm()

const items = ref([])
const loading = ref(true)
const search = ref('')

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (!term) return items.value
  return items.value.filter((item) => item.code.includes(term.replace(/\s+/g, '-')) || item.name.toLowerCase().includes(term))
})

async function fetchItems() {
  loading.value = true
  try {
    const { data } = await api.get(props.endpoint, { params: props.params })
    items.value = data.data
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}
onMounted(fetchItems)

const modalOpen = ref(false)
const editing = ref(null)
const form = reactive({ name: '' })
const errors = ref({})
const saving = ref(false)

function openCreate() {
  editing.value = null
  form.name = ''
  errors.value = {}
  modalOpen.value = true
}

function openEdit(item) {
  editing.value = item
  form.name = item.name
  errors.value = {}
  modalOpen.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  try {
    const { data } = editing.value
      ? await api.put(`${props.endpoint}/${editing.value.id}`, form)
      : await api.post(props.endpoint, form)
    toast.success(data.message)
    modalOpen.value = false
    await fetchItems()
    emit('changed')
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}

async function remove(item) {
  const ok = await confirm({
    title: `Eliminar ${props.singular}`,
    message: `Eliminar "${item.name}"?`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    const { data } = await api.delete(`${props.endpoint}/${item.id}`)
    toast.success(data.message)
    await fetchItems()
    emit('changed')
  } catch (error) {
    toast.error(parseError(error).message)
  }
}

defineExpose({ openCreate })
</script>

<template>
  <div>
    <div class="toolbar">
      <div class="search-input" style="flex: 1">
        <AppIcon name="search" :size="16" />
        <input v-model="search" class="input" :placeholder="`Procurar ${singular}…`" />
      </div>
      <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> Adicionar</button>
    </div>

    <div v-if="loading" class="stack">
      <div v-for="n in 3" :key="n" class="skeleton" style="height: 48px; border-radius: 10px" />
    </div>
    <div v-else-if="!filtered.length" class="card">
      <EmptyState :icon="icon" :title="search ? 'Nada encontrado' : `Ainda sem registos`" />
    </div>
    <div v-else class="table-wrap">
      <table class="table">
        <thead>
          <tr><th>Nome</th><th>Código</th><th v-if="countKey">{{ countLabel }}</th><th /></tr>
        </thead>
        <tbody>
          <tr v-for="item in filtered" :key="item.id">
            <td data-label="Nome" class="cell-main">{{ item.name }}</td>
            <td data-label="Código"><span class="chip">{{ item.code }}</span></td>
            <td v-if="countKey" :data-label="countLabel">{{ item[countKey] }}</td>
            <td data-label="" class="actions">
              <button class="icon-btn" title="Editar" @click="openEdit(item)"><AppIcon name="edit" :size="16" /></button>
              <button class="icon-btn" title="Eliminar" @click="remove(item)"><AppIcon name="trash" :size="16" /></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal :open="modalOpen" :title="editing ? `Editar ${singular}` : `Nova ${singular}`" width="440px" @close="modalOpen = false">
      <form :id="`form-${endpoint}`" @submit.prevent="save">
        <FormField label="Nome" :error="errors.name"
          hint="Espaços, maiúsculas e acentos não contam para nomes repetidos." required>
          <input v-model="form.name" class="input" :class="{ 'has-error': errors.name }" :placeholder="placeholder" autofocus />
        </FormField>
      </form>
      <template #footer>
        <button class="btn btn-ghost" @click="modalOpen = false">Cancelar</button>
        <button class="btn btn-primary" :form="`form-${endpoint}`" :disabled="saving">Guardar</button>
      </template>
    </AppModal>
  </div>
</template>
