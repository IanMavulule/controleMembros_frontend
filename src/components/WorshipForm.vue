<script setup>
import { onMounted } from 'vue'
import { useLookups } from '@/composables/useLookups'
import FormField from './FormField.vue'

/**
 * Campos de um culto. A hora de fim não existe aqui: só se define ao finalizar o culto.
 */
const props = defineProps({
  form: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
})

const { lookups, load } = useLookups()
onMounted(() => load('programs'))
</script>

<template>
  <div class="grid-2">
    <FormField label="Programa" :error="errors.program_id" class="span-2" required>
      <select v-model="props.form.program_id" class="select" :class="{ 'has-error': errors.program_id }">
        <option :value="null">Selecione o programa</option>
        <option v-for="program in lookups.programs" :key="program.id" :value="program.id">{{ program.name }}</option>
      </select>
    </FormField>
    <FormField label="Nome do culto" :error="errors.name" class="span-2" required>
      <input v-model="props.form.name" class="input" placeholder="Ex.: Culto de Domingo" :class="{ 'has-error': errors.name }" />
    </FormField>
    <FormField label="Tema (opcional)" :error="errors.title" class="span-2">
      <input v-model="props.form.title" class="input" placeholder="Ex.: A fé que move montanhas" />
    </FormField>
    <FormField label="Data" :error="errors.date" required>
      <input v-model="props.form.date" type="date" class="input" :class="{ 'has-error': errors.date }" />
    </FormField>
    <FormField label="Hora de início" :error="errors.start_time" required>
      <input v-model="props.form.start_time" type="time" class="input" :class="{ 'has-error': errors.start_time }" />
    </FormField>
  </div>
</template>
