import type { ProjectProgress } from '~/types'
import { getAuthToken } from '~/composables/useTasksData'
import { getWorkspaceHeaders } from '~/composables/useWorkspace'
import { ref } from 'vue'

// Estado dos projetos
const gestorProjectsRef = ref<ProjectProgress[]>([])
const isLoadingProjects = ref(false)

// Controle de contexto e requisições
let lastFetchedContext: string | null = null
let pendingFetch: {
  context: string
  promise: Promise<void>
} | null = null

let fetchVersion = 0
let projectsGeneration = 0

function getHeaders(): Record<string, string> {
  const token = getAuthToken()

  return {
    Accept: 'application/json',
    ...(token ? {
      Authorization: `Bearer ${token}`,
    } : {}),
    ...getWorkspaceHeaders(),
  }
}

function getContext(headers: Record<string, string>): string | null {
  const authorization = headers.Authorization

  if (!authorization) return null

  const workspaceId = headers['X-Workspace-Id']

  if (!workspaceId) return null

  return `${authorization}:${workspaceId}`
}

function getBaseURL() {
  const config = useRuntimeConfig()

  return (config.public.apiBase as string) || 'http://localhost:8080/api'
}

/**
 * Normaliza os dados do gestor retornados pela API.
 */
function mapProjectGestor(gestor: any) {
  if (!gestor) return null

  return {
    id: String(gestor.id),
    name: gestor.name || 'Gestor não identificado',
  }
}

/**
 * Normaliza os dados dos projetos.
 */
function mapProject(
  p: any,
  dashboard = true,
): ProjectProgress {
  return {
    id: String(p.id),
    name: p.name || p.nome || 'Projeto sem nome',
    color: p.color || 'bg-violet-500',
    progress: Number(p.progress ?? p.progresso ?? 0),

    completedTasks: dashboard
      ? Number(p.completedTasks ?? p.tarefas_concluidas ?? 0)
      : 0,

    totalTasks: dashboard
      ? Number(p.totalTasks ?? p.total_tarefas ?? 0)
      : 0,

    teams: p.teams || [],
    gestor: mapProjectGestor(p.gestor),
    description: p.description || p.descricao || '',
    meta: p.meta ?? null,
    prioridade: p.prioridade || p.priority || 'media',

    data_previsao_fim: p.data_previsao_fim
      ? new Date(p.data_previsao_fim).toLocaleDateString('pt-BR', {
          timeZone: 'UTC',
        })
      : '',
  }
}

/**
 * Busca projetos do usuário e workspace ativos.
 */
export async function fetchUserProjectsFromSupabase(
  force = false,
): Promise<void> {
  if (import.meta.server) return

  const headers = getHeaders()
  const context = getContext(headers)

  if (!context) {
    clearProjectsState()
    return
  }

  if (
    !force &&
    lastFetchedContext === context &&
    gestorProjectsRef.value.length > 0
  ) {
    return
  }

  if (!force && pendingFetch?.context === context) {
    return pendingFetch.promise
  }

  if (lastFetchedContext !== context) {
    gestorProjectsRef.value = []
    lastFetchedContext = null
  }

  const generation = projectsGeneration
  const currentVersion = ++fetchVersion
  const baseURL = getBaseURL()

  const promise = (async () => {
    isLoadingProjects.value = true

    try {
      const res = await $fetch<any>('/dashboard/projects', {
        baseURL,
        headers,
      })

      if (
        generation !== projectsGeneration ||
        currentVersion !== fetchVersion
      ) {
        return
      }

      const data = Array.isArray(res) ? res : res?.data

      if (Array.isArray(data)) {
        gestorProjectsRef.value = data.map(p => mapProject(p))
        lastFetchedContext = context
      }
    } catch (e) {
      if (
        generation === projectsGeneration &&
        currentVersion === fetchVersion
      ) {
        console.error('Erro ao buscar projetos do Supabase:', e)
      }
    } finally {
      if (
        generation === projectsGeneration &&
        currentVersion === fetchVersion
      ) {
        isLoadingProjects.value = false
        pendingFetch = null
      }
    }
  })()

  pendingFetch = { context, promise }

  return promise
}

/**
 * Limpa os projetos ao trocar de workspace ou sair da conta.
 */
export function clearProjectsState(): void {
  if (import.meta.server) return

  projectsGeneration++
  fetchVersion++

  gestorProjectsRef.value = []
  lastFetchedContext = null
  pendingFetch = null
  isLoadingProjects.value = false
}

/**
 * Busca todos os projetos disponíveis ao administrador.
 */
export async function fetchAllProjectsFromSupabase(): Promise<ProjectProgress[]> {
  if (import.meta.server) return []

  const generation = projectsGeneration
  const headers = getHeaders()

  if (!getContext(headers)) return []

  try {
    const res = await $fetch<any>('/projects', {
      baseURL: getBaseURL(),
      headers,
    })

    if (generation !== projectsGeneration) return []

    const data = Array.isArray(res) ? res : res?.data

    if (Array.isArray(data)) {
      return data.map(p => mapProject(p, false))
    }
  } catch (e) {
    if (generation === projectsGeneration) {
      console.error('Erro ao buscar todos os projetos no Supabase:', e)
    }
  }

  return []
}

/**
 * Cria um projeto.
 */
export async function createProjectInSupabase(payload: {
  nome: string
  descricao?: string
  meta?: string | null
  prioridade?: string
  data_inicio?: string
  data_previsao_fim?: string | null
  gestores?: number[]
}): Promise<boolean> {
  if (import.meta.server) return false

  const generation = projectsGeneration
  const headers = getHeaders()

  if (!getContext(headers)) return false
  const nuxtApp = useNuxtApp()

  try {
    await $fetch('/projects', {
      method: 'POST',
      baseURL: getBaseURL(),
      headers,
      body: payload,
      retry: 0,
    })

    if (generation !== projectsGeneration) return false

    await nuxtApp.runWithContext(() => fetchUserProjectsFromSupabase(true))

    return generation === projectsGeneration
  } catch (e) {
    if (generation === projectsGeneration) {
      console.error('Erro ao criar projeto no Supabase:', e)
    }

    return false
  }
}

/**
 * Atualiza um projeto.
 */
export async function updateProjectInSupabase(
  id: string,
  payload: {
    nome?: string
    descricao?: string
    meta?: string | null
    prioridade?: string
    data_previsao_fim?: string | null
    gestores?: number[]
  },
): Promise<boolean> {
  if (import.meta.server) return false

  const generation = projectsGeneration
  const headers = getHeaders()

  if (!getContext(headers)) return false
  const nuxtApp = useNuxtApp()

  try {
    await $fetch(`/projects/${id}`, {
      method: 'PUT',
      baseURL: getBaseURL(),
      headers,
      body: payload,
      retry: 0,
    })

    if (generation !== projectsGeneration) return false

    await nuxtApp.runWithContext(() => fetchUserProjectsFromSupabase(true))

    return generation === projectsGeneration
  } catch (e) {
    if (generation === projectsGeneration) {
      console.error('Erro ao atualizar projeto no Supabase:', e)
    }

    return false
  }
}

/**
 * Exclui um projeto.
 */
export async function deleteProjectFromSupabase(
  id: string,
  confirmation: string,
): Promise<boolean> {
  if (import.meta.server) return false
  if (confirmation !== 'EXCLUIR') return false

  const generation = projectsGeneration
  const headers = getHeaders()

  if (!getContext(headers)) return false
  const nuxtApp = useNuxtApp()

  try {
    await $fetch(`/projects/${id}`, {
      method: 'DELETE',
      body: { confirmation },
      baseURL: getBaseURL(),
      headers,
      retry: 0,
    })

    if (generation !== projectsGeneration) return false

    await nuxtApp.runWithContext(() => fetchUserProjectsFromSupabase(true))

    return generation === projectsGeneration
  } catch (e) {
    if (generation === projectsGeneration) {
      console.error('Erro ao excluir projeto no Supabase:', e)
    }

    return false
  }
}

/**
 * Retorna os projetos do usuário logado.
 */
export function useUserProjects(): ProjectProgress[] {
  if (import.meta.client) {
    fetchUserProjectsFromSupabase()
  }

  return gestorProjectsRef.value
}

/**
 * Ref reativa dos projetos.
 */
export function useGestorProjectsRef() {
  return gestorProjectsRef
}

/**
 * Ref de carregamento dos projetos.
 */
export function useProjectsLoading() {
  return isLoadingProjects
}