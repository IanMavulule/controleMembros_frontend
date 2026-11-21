/**
 * Gravações em curso feitas por campos do formulário (ex.: criar uma zona/bairro ao sair do campo).
 * O formulário chama waitForPendingSaves() antes de montar o payload, para não enviar sem elas.
 */
const pending = new Set()

export function trackPendingSave(promise) {
  pending.add(promise)
  promise.finally(() => pending.delete(promise))
  return promise
}

export async function waitForPendingSaves() {
  if (pending.size) {
    await Promise.allSettled([...pending])
  }
}
