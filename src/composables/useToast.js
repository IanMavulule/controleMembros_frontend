import { reactive } from 'vue'

const state = reactive({ items: [] })
let nextId = 1

function push(message, type = 'success', timeout = 3800) {
  const id = nextId++
  state.items.push({ id, message, type })
  setTimeout(() => dismiss(id), timeout)
}

function dismiss(id) {
  const index = state.items.findIndex((item) => item.id === id)
  if (index !== -1) state.items.splice(index, 1)
}

export function useToast() {
  return {
    items: state.items,
    success: (message) => push(message, 'success'),
    error: (message) => push(message, 'error', 5500),
    info: (message) => push(message, 'info'),
    dismiss,
  }
}
