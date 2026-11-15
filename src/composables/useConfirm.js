import { reactive } from 'vue'

const state = reactive({
  open: false,
  title: '',
  message: '',
  confirmText: 'Confirmar',
  danger: false,
  resolve: null,
})

/**
 * Diálogo de confirmação baseado em promessa:
 * if (await confirm({ title, message, danger: true })) { ... }
 */
export function useConfirm() {
  function confirm({ title, message, confirmText = 'Confirmar', danger = false }) {
    return new Promise((resolve) => {
      Object.assign(state, { open: true, title, message, confirmText, danger, resolve })
    })
  }

  function answer(value) {
    state.resolve?.(value)
    state.open = false
    state.resolve = null
  }

  return { state, confirm, answer }
}
