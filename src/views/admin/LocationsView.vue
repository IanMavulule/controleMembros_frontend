<script setup>
import { useLookups } from '@/composables/useLookups'
import SimpleCrud from '@/components/SimpleCrud.vue'

const { refresh } = useLookups()
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Zonas / bairros</h1>
        <p class="page-subtitle">Indicam onde a pessoa vive. Uma zona/bairro com pessoas não pode ser eliminada.</p>
      </div>
    </div>
    <SimpleCrud
      endpoint="/locations"
      singular="zona/bairro"
      icon="map"
      count-key="people_count"
      count-label="Pessoas"
      placeholder="Ex.: Matola Rio"
      :params="{ per_page: 500 }"
      @changed="refresh('locations')"
    />
  </div>
</template>
