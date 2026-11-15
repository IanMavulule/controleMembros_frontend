import axios from 'axios'

const TOKEN_KEY = 'cm_token'

export const tokenStorage = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* armazenamento indisponível: a sessão dura até fechar o separador */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignorar */
    }
  },
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let onUnauthorized = () => {}
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLogin = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLogin) {
      onUnauthorized()
    }
    return Promise.reject(error)
  },
)

/**
 * Normaliza os erros da API: mensagem principal + erros de validação por campo.
 */
export function parseError(error) {
  const data = error?.response?.data
  const status = error?.response?.status
  const fieldErrors = {}

  if (data?.errors && typeof data.errors === 'object') {
    for (const [field, messages] of Object.entries(data.errors)) {
      fieldErrors[field] = Array.isArray(messages) ? messages[0] : String(messages)
    }
  }

  let message = data?.message
  if (!message) {
    message = status ? 'Ocorreu um erro inesperado.' : 'Sem ligação ao servidor. Verifique a sua ligação.'
  }

  return { status, message, fieldErrors }
}

/**
 * Remove filtros vazios antes de enviar como query string.
 */
export function cleanParams(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined),
  )
}

export default api
