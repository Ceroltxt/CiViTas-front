import type { TeamDetail, UserSummary } from '~/types'
import { getAuthToken } from '~/composables/useTasksData'
import { getWorkspaceHeaders } from '~/composables/useWorkspace'
import { ENDPOINTS } from '~/services/endpoints'
import { ref } from 'vue'

const teamsRef = ref<TeamDetail[]>([])

let teamsGeneration = 0
let fetchVersion = 0

function getApiConfig() {
  const config = useRuntimeConfig()
  const token = getAuthToken()
  const workspaceHeaders = getWorkspaceHeaders()

  const baseURL = (config.public.apiBase as string)
    || 'http://localhost:8080/api'

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...workspaceHeaders,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  return {
    baseURL,
    headers,
    authorized: Boolean(token && workspaceHeaders['X-Workspace-Id']),
  }
}

export function clearTeamsState(): void {
  if (import.meta.server) return

  teamsGeneration++
  fetchVersion++
  teamsRef.value = []
}

export async function fetchTeamsFromSupabase(): Promise<void> {
  if (import.meta.server) return

  const { baseURL, headers, authorized } = getApiConfig()

  if (!authorized) {
    clearTeamsState()
    return
  }

  const generation = teamsGeneration
  const version = ++fetchVersion

  try {
    const res = await $fetch<any>(ENDPOINTS.teams, {
      baseURL,
      headers,
    })

    if (
      generation !== teamsGeneration
      || version !== fetchVersion
    ) return

    const list = Array.isArray(res) ? res : res?.data

    teamsRef.value = Array.isArray(list) ? list : []
  } catch (error) {
    if (
      generation === teamsGeneration
      && version === fetchVersion
    ) {
      teamsRef.value = []
      console.error('Erro ao buscar equipes:', error)
    }
  }
}

async function fetchWorkspaceUsers(
  endpoint: string,
): Promise<UserSummary[]> {
  if (import.meta.server) return []

  const generation = teamsGeneration
  const nuxtApp = useNuxtApp()

  try {
    const { baseURL, headers, authorized } = getApiConfig()

    if (!authorized) return []

    const res = await $fetch<any>(endpoint, {
      baseURL,
      headers,
    })

    if (generation !== teamsGeneration) return []

    const list = Array.isArray(res) ? res : res?.data

    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function fetchGestoresFromSupabase(): Promise<UserSummary[]> {
  return fetchWorkspaceUsers('/gestores')
}

export function fetchColaboradoresFromSupabase(): Promise<UserSummary[]> {
  return fetchWorkspaceUsers('/colaboradores')
}

export async function createTeamInSupabase(payload: {
  nome: string
  matricula_gestor: number
  ID_projeto?: number | null
  membros?: number[]
  descricao?: string
  prazo?: string
}): Promise<{ success: boolean; error?: string }> {
  if (import.meta.server) return { success: false }

  const generation = teamsGeneration
  const nuxtApp = useNuxtApp()

  try {
    const { baseURL, headers, authorized } = getApiConfig()

    if (!authorized) {
      return {
        success: false,
        error: 'Workspace não identificado.',
      }
    }

    const res = await $fetch<any>(ENDPOINTS.teams, {
      method: 'POST',
      baseURL,
      headers,
      body: payload,
      retry: 0,
    })

    if (generation !== teamsGeneration) {
      return { success: false }
    }

    const created = res?.data || res

    if (created?.id) {
      teamsRef.value = [
        created,
        ...teamsRef.value.filter(
          team => String(team.id) !== String(created.id),
        ),
      ]
    }

    await nuxtApp.runWithContext(() => fetchTeamsFromSupabase())

    return { success: generation === teamsGeneration }
  } catch (error: any) {
    return {
      success: false,
      error: error.response?._data?.message
        || 'Não foi possível criar a equipe.',
    }
  }
}

export async function updateTeamInSupabase(
  id: string,
  payload: {
    nome?: string
    matricula_gestor?: number
    membros?: number[]
  },
): Promise<boolean> {
  if (import.meta.server) return false

  const generation = teamsGeneration
  const nuxtApp = useNuxtApp()

  try {
    const { baseURL, headers, authorized } = getApiConfig()

    if (!authorized) return false

    await $fetch(`${ENDPOINTS.teams}/${id}`, {
      method: 'PUT',
      baseURL,
      headers,
      body: payload,
      retry: 0,
    })

    if (generation !== teamsGeneration) return false

    await nuxtApp.runWithContext(() => fetchTeamsFromSupabase())

    return generation === teamsGeneration
  } catch {
    return false
  }
}

export async function deleteTeamFromSupabase(
  id: string,
): Promise<boolean> {
  if (import.meta.server) return false

  const generation = teamsGeneration
  const nuxtApp = useNuxtApp()

  try {
    const { baseURL, headers, authorized } = getApiConfig()

    if (!authorized) return false

    await $fetch(`${ENDPOINTS.teams}/${id}`, {
      method: 'DELETE',
      baseURL,
      headers,
      retry: 0,
    })

    if (generation !== teamsGeneration) return false

    teamsRef.value = teamsRef.value.filter(
      team => String(team.id) !== String(id),
    )

    await nuxtApp.runWithContext(() => fetchTeamsFromSupabase())

    return generation === teamsGeneration
  } catch {
    return false
  }
}

export function useTeamsData(): TeamDetail[] {
  if (import.meta.client) {
    fetchTeamsFromSupabase()
  }

  return teamsRef.value
}
