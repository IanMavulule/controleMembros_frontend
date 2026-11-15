<script setup>
import { useLookups } from '@/composables/useLookups'
import SimpleCrud from '@/components/SimpleCrud.vue'

const { refresh } = useLookups()
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Turmas</h1>
        <p class="page-subtitle">Cada pessoa pertence a uma turma. Uma turma com pessoas não pode ser eliminada.</p>
      </div>
    </div>
    <SimpleCrud
      endpoint="/class-groups"
      singular="turma"
      icon="book"
      count-key="people_count"
      count-label="Pessoas"
      placeholder="Ex.: Turma dos Jovens"
      @changed="refresh('classGroups')"
    />
  </div>
</template>
