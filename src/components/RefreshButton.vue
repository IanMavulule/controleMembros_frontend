<script setup>
import { ref } from 'vue'
import AppIcon from './AppIcon.vue'

/**
 * Botão "Actualizar": volta a pedir os dados à API sem recarregar a página.
 * `action` deve devolver uma Promise e tratar os seus próprios erros.
 */
const props = defineProps({
  action: { type: Function, required: true },
})

const loading = ref(false)

async function run() {
  if (loading.value) return
  loading.value = true
  try {
    await props.action()
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <button type="button" class="btn btn-ghost" :disabled="loading" :aria-busy="loading" @click="run">
    <AppIcon name="refresh" :size="16" :class="{ spinning: loading }" />
    {{ loading ? 'A actualizar…' : 'Actualizar' }}
  </button>
</template>

<style scoped>
.spinning { animation: refresh-spin 0.8s linear infinite; }
@keyframes refresh-spin { to { transform: rotate(360deg); } }
</style>
