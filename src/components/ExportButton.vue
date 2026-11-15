<script setup>
import { ref } from 'vue'
import { downloadFile } from '@/services/download'
import { parseError } from '@/services/api'
import { useToast } from '@/composables/useToast'
import AppIcon from './AppIcon.vue'

/**
 * Botão "Exportar Excel": envia os mesmos filtros da listagem para o endpoint de exportação.
 */
const props = defineProps({
  url: { type: String, required: true },
  params: { type: Object, default: () => ({}) },
  label: { type: String, default: 'Exportar Excel' },
  small: { type: Boolean, default: false },
})

const toast = useToast()
const loading = ref(false)

async function run() {
  loading.value = true
  try {
    const name = await downloadFile(props.url, props.params)
    toast.success(`Ficheiro ${name} descarregado.`)
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <button type="button" class="btn btn-ghost" :class="{ 'btn-sm': small }" :disabled="loading" @click="run">
    <AppIcon name="download" :size="16" />
    {{ loading ? 'A exportar…' : label }}
  </button>
</template>
