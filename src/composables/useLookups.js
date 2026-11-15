import { reactive } from 'vue'
import api from '@/services/api'

/**
 * Listas de apoio (turmas, províncias, locais, programas) carregadas uma vez
 * e partilhadas entre ecrãs. Chamar refresh(nome) depois de alterar uma delas.
 */
const state = reactive({
  classGroups: [],
  provinces: [],
  locations: [],
  programs: [],
})
const pending = {}

const loaders = {
  classGroups: async () => (await api.get('/class-groups')).data.data,
  provinces: async () => (await api.get('/provinces')).data.data,
  locations: async () => (await api.get('/locations', { params: { per_page: 500 } })).data.data,
  programs: async () => (await api.get('/programs', { params: { per_page: 200, is_active: true } })).data.data,
}

async function load(name, force = false) {
  if (!force && state[name].length) return state[name]
  if (!force && pending[name]) return pending[name]
  pending[name] = loaders[name]()
    .then((items) => (state[name] = items))
    .finally(() => delete pending[name])
  return pending[name]
}

export function useLookups() {
  return {
    lookups: state,
    load: (...names) => Promise.all(names.map((name) => load(name))),
    refresh: (name) => load(name, true),
  }
}
