import { useState, useCookie, useRuntimeConfig } from '#imports'

export interface Workspace {
  id: number | string
  nome: string
  role: 'admin' | 'gestor' | 'colaborador' | string
}

export function useWorkspace() {
  const config = useRuntimeConfig()
  
  const workspaces = useState<Workspace[]>('user_workspaces', () => [])
  const sessionVersion = useState<number>(
    'auth_session_version',
    () => 0,
  )

  const authToken = useCookie<string | null>('auth_token')

  const activeWorkspaceId = useCookie<string | null>('active_workspace_id', {
    maxAge: 60 * 60 * 24 * 7,
    sameSite: 'lax',
  })
  
  const activeWorkspace = computed(() => {
    if (!activeWorkspaceId.value) return null
    return workspaces.value.find(w => String(w.id) === String(activeWorkspaceId.value)) || null
  })

  async function fetchWorkspaces(): Promise<Workspace[]> {
    const token = authToken.value

    if (!token) {
      workspaces.value = []
      activeWorkspaceId.value = null
      return []
    }

    const version = sessionVersion.value

    const baseURL = (config.public.apiBase as string)
      || 'http://localhost:8080/api'

    try {
      const data = await $fetch<Workspace[]>('/workspaces', {
        baseURL,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      if (version !== sessionVersion.value) return []

      workspaces.value = Array.isArray(data) ? data : []

      if (
        activeWorkspaceId.value
        && !workspaces.value.some(
          w => String(w.id) === String(activeWorkspaceId.value),
        )
      ) {
        activeWorkspaceId.value = null
      }

      return workspaces.value
    } catch (e) {
      if (version === sessionVersion.value) {
        workspaces.value = []
        activeWorkspaceId.value = null
      }

      console.error('Erro ao buscar workspaces:', e)
      return []
    }
  }

  function selectWorkspace(workspaceId: string | number): boolean {
    const workspace = workspaces.value.find(
      w => String(w.id) === String(workspaceId),
    )

    if (!workspace) return false

    activeWorkspaceId.value = String(workspace.id)

    return true
  }

  return {
    workspaces,
    activeWorkspaceId,
    activeWorkspace,
    fetchWorkspaces,
    selectWorkspace
  }
}

export function getWorkspaceHeaders(): Record<string, string> {
  const activeId = useCookie<string | null>('active_workspace_id').value
  if (!activeId) return {}
  return {
    'X-Workspace-Id': String(activeId)
  }
}
