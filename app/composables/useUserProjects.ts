import type { ProjectProgress } from '~/types'
import { getAuthToken } from '~/composables/useTasksData'
import { ref } from 'vue'

// --- Estado global singleton ---
const gestorProjectsRef = ref<ProjectProgress[]>([])
const isLoadingProjects = ref(false)

// Rastreia os dados pelo usuário e workspace ativos
let lastFetchedContext: string | null = null
let pendingFetch: { context: string; promise: Promise<void> } | null = null
let fetchVersion = 0

function getActiveWorkspaceId(): string | null {
  if (typeof document === 'undefined') return null

  const match = document.cookie.match(/(?:^|;\s*)active_workspace_id=([^;]*)/)
  if (!match?.[1]) return null

  let value = decodeURIComponent(match[1])

  if (value.startsWith('"') && value.endsWith('"')) {
    value = value.slice(1, -1)
  }

  return value || null
}

function getHeaders() {
  const token = getAuthToken()
  const workspaceId = getActiveWorkspaceId()

  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  if (workspaceId) {
    headers['X-Workspace-Id'] = workspaceId
  }

  return headers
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
 * Busca projetos alocados ao usuário logado via /dashboard/projects.
 * Deduplica chamadas simultâneas do mesmo usuário e workspace.
 */
export async function fetchUserProjectsFromSupabase(force = false): Promise<void> {
  if (typeof window === 'undefined') return

  const token = getAuthToken()
  if (!token) return

  const workspaceId = getActiveWorkspaceId()
  const context = `${token}:${workspaceId ?? 'default'}`

  if (
    !force &&
    lastFetchedContext === context &&
    gestorProjectsRef.value.length > 0
  ) {
    return
  }

  if (pendingFetch?.context === context) {
    return pendingFetch.promise
  }

  const currentVersion = ++fetchVersion

  const promise = (async () => {
    isLoadingProjects.value = true

    try {
      const res = await $fetch<any>('/dashboard/projects', {
        baseURL: getBaseURL(),
        headers: getHeaders(),
      })

      const data = Array.isArray(res) ? res : res?.data

      if (Array.isArray(data) && currentVersion === fetchVersion) {
        gestorProjectsRef.value = data.map(p => ({
          id: String(p.id),
          name: p.name || p.nome || 'Projeto sem nome',
          color: p.color || 'bg-violet-500',
          progress: Number(p.progress ?? p.progresso ?? 0),
          completedTasks: Number(p.completedTasks ?? p.tarefas_concluidas ?? 0),
          totalTasks: Number(p.totalTasks ?? p.total_tarefas ?? 0),
          teams: p.teams || [],
          gestor: mapProjectGestor(p.gestor),
          description: p.description || p.descricao || '',
          prioridade: p.prioridade || p.priority || 'media',
          data_previsao_fim: p.data_previsao_fim
            ? new Date(p.data_previsao_fim).toLocaleDateString('pt-BR', {
                timeZone: 'UTC',
              })
            : '',
        }))

        lastFetchedContext = context
      }
    } catch (e) {
      console.error('Erro ao buscar projetos do Supabase:', e)
    } finally {
      if (currentVersion === fetchVersion) {
        isLoadingProjects.value = false
        pendingFetch = null
      }
    }
  })()

  pendingFetch = { context, promise }

  return promise
}

/** Limpa o cache de projetos (usar no logout). */
export function clearProjectsState(): void {
  fetchVersion++
  gestorProjectsRef.value = []
  lastFetchedContext = null
  pendingFetch = null
  isLoadingProjects.value = false
}

/** Busca TODOS os projetos (admin) via /projects. */
export async function fetchAllProjectsFromSupabase(): Promise<ProjectProgress[]> {
  try {
    const res = await $fetch<any>('/projects', {
      baseURL: getBaseURL(),
      headers: getHeaders(),
    })

    const data = Array.isArray(res) ? res : res?.data

    if (Array.isArray(data)) {
      return data.map(p => ({
        id: String(p.id),
        name: p.name || p.nome || 'Projeto sem nome',
        color: p.color || 'bg-violet-500',
        progress: Number(p.progress ?? p.progresso ?? 0),
        completedTasks: 0,
        totalTasks: 0,
        teams: p.teams || [],
        gestor: mapProjectGestor(p.gestor),
        data_previsao_fim: p.data_previsao_fim
          ? new Date(p.data_previsao_fim).toLocaleDateString('pt-BR', {
              timeZone: 'UTC',
            })
          : '',
      }))
    }
  } catch (e) {
    console.error('Erro ao buscar todos os projetos no Supabase:', e)
  }

  return []
}

export async function createProjectInSupabase(payload: {
  nome: string
  descricao?: string
  prioridade?: string
  data_inicio?: string
  data_previsao_fim?: string
  gestores?: number[]
}): Promise<boolean> {
  try {
    await $fetch<any>('/projects', {
      method: 'POST',
      baseURL: getBaseURL(),
      headers: getHeaders(),
      body: payload,
    })

    await fetchUserProjectsFromSupabase(true)
    return true
  } catch (e) {
    console.error('Erro ao criar projeto no Supabase:', e)
    return false
  }
}

export async function updateProjectInSupabase(
  id: string,
  payload: {
    nome?: string
    descricao?: string
    prioridade?: string
  },
): Promise<boolean> {
  try {
    await $fetch<any>(`/projects/${id}`, {
      method: 'PUT',
      baseURL: getBaseURL(),
      headers: getHeaders(),
      body: payload,
    })

    await fetchUserProjectsFromSupabase(true)
    return true
  } catch (e) {
    console.error('Erro ao atualizar projeto no Supabase:', e)
    return false
  }
}

export async function deleteProjectFromSupabase(id: string): Promise<boolean> {
  try {
    await $fetch(`/projects/${id}`, {
      method: 'DELETE',
      baseURL: getBaseURL(),
      headers: getHeaders(),
    })

    await fetchUserProjectsFromSupabase(true)
    return true
  } catch (e) {
    console.error('Erro ao excluir projeto no Supabase:', e)
    return false
  }
}

/** Retorna array reativo dos projetos do usuário logado. */
export function useUserProjects(): ProjectProgress[] {
  if (typeof window !== 'undefined') {
    fetchUserProjectsFromSupabase()
  }

  return gestorProjectsRef.value
}

/** Ref reativa dos projetos (para computed e v-model). */
export function useGestorProjectsRef() {
  return gestorProjectsRef
}

/** Ref de loading dos projetos. */
export function useProjectsLoading() {
  return isLoadingProjects
}