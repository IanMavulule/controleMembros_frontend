<script setup>
import { reactive, ref, useId, watch } from 'vue'
import api, { parseError } from '@/services/api'
import { useToast } from '@/composables/useToast'
import AppModal from './AppModal.vue'
import FormField from './FormField.vue'

/**
 * Registo rápido de uma pessoa, só com nome e número. O género vem definido por quem abre
 * o modal. A pessoa fica logo gravada, como visitante, e é devolvida em "created".
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  gender: { type: String, required: true },
  /** Texto já escrito na pesquisa: preenche o nome ou, se for um número, o celular. */
  initialText: { type: String, default: '' },
})
const emit = defineEmits(['close', 'created'])

const toast = useToast()
const formId = useId()
const form = reactive({ name: '', phone: '' })
const errors = ref({})
const saving = ref(false)

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    const text = props.initialText.trim()
    const isPhone = /^[+\d\s]+$/.test(text)
    Object.assign(form, { name: isPhone ? '' : text, phone: isPhone ? text : '' })
    errors.value = {}
  },
)

async function save() {
  if (!form.name.trim()) {
    errors.value = { name: 'Indique o nome completo.' }
    return
  }
  saving.value = true
  errors.value = {}
  try {
    const { data } = await api.post('/people', { name: form.name, phone: form.phone || null, gender: props.gender })
    toast.success(data.message)
    emit('created', data.data)
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppModal
    :open="open"
    stacked
    title="Registar nova pessoa"
    :subtitle="`Género: ${gender === 'female' ? 'Feminino' : 'Masculino'}. Os restantes dados podem ser completados em Pessoas.`"
    width="420px"
    @close="emit('close')"
  >
    <form :id="formId" class="quick-form" @submit.prevent="save">
      <FormField label="Nome completo" :error="errors.name" required>
        <input v-model="form.name" class="input" :class="{ 'has-error': errors.name }" placeholder="Ex.: Maria Cossa" />
      </FormField>
      <FormField label="Celular (opcional)" :error="errors.phone">
        <input
          v-model="form.phone"
          class="input"
          :class="{ 'has-error': errors.phone }"
          inputmode="tel"
          placeholder="+258 8X XXX XXXX"
        />
      </FormField>
    </form>
    <template #footer>
      <button type="button" class="btn btn-ghost" @click="emit('close')">Cancelar</button>
      <button class="btn btn-primary" :form="formId" :disabled="saving">{{ saving ? 'A guardar…' : 'Registar e escolher' }}</button>
    </template>
  </AppModal>
</template>

<style scoped>
.quick-form { display: grid; gap: 16px; }
</style>
