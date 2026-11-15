<script setup>
import AppIcon from './AppIcon.vue'

const props = defineProps({
  meta: { type: Object, default: null },
})
const emit = defineEmits(['change'])

function go(page) {
  if (!props.meta || page < 1 || page > props.meta.last_page) return
  emit('change', page)
}
</script>

<template>
  <div v-if="meta && meta.total > 0" class="pagination">
    <span class="faint">{{ meta.from }}–{{ meta.to }} de {{ meta.total }}</span>
    <div v-if="meta.last_page > 1" class="row">
      <button class="btn btn-ghost btn-sm" :disabled="meta.current_page <= 1" @click="go(meta.current_page - 1)">
        <AppIcon name="chevronLeft" :size="16" /> Anterior
      </button>
      <span class="faint">{{ meta.current_page }} / {{ meta.last_page }}</span>
      <button class="btn btn-ghost btn-sm" :disabled="meta.current_page >= meta.last_page" @click="go(meta.current_page + 1)">
        Seguinte <AppIcon name="chevronRight" :size="16" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 16px;
}
</style>
