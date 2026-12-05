import { computed } from 'vue'
import { useState, useCookie, useRuntimeConfig } from '#imports'

export type WorkspaceRole = 'admin' | 'gestor' | 'colaborador'

export interface Workspace {
  id: number | string
  nome: string
  role: WorkspaceRole
}

function isValidWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object') return false

  const workspace = value as Workspace

  return (
    Number.isSafeInteger(Number(workspace.id))
    && Number(workspace.id) > 0
    && typeof workspace.nome === 'string'
    && ['admin', 'gestor', 'colaborador'].includes(workspace.role)
  )
}

export function useActiveWorkspaceId() {
  const cookie = useCookie<string | null>('active_workspace_id', {
    maxAge: 60 * 60 * 24 * 7,
    sameSite: 'lax',
  })

  const state = useState<string | null>(
    'active_workspace_state',
    () => cookie.value ? String(cookie.value) : null,
  )

  return computed<string | null>({
    get: () => state.value,
    set: (value) => {
      state.value = value
      cookie.value = value
    },
  })
}

export function useWorkspace() {
  const config = useRuntimeConfig()

  const workspaces = useState<Workspace[]>('user_workspaces', () => [])
  const sessionVersion = useState<number>('auth_session_version', () => 0)

  const isCreating = useState<boolean>('workspace_creating', () => false)
  const mutationSession = useState<number | null>('workspace_mutation_session', () => null)
  const isUpdating = computed(() => mutationSession.value === sessionVersion.value)
  const workspaceError = useState<string | null>('workspace_error', () => null)
  const fetchVersion = useState<number>('workspace_fetch_version', () => 0)

  const authToken = useCookie<string | null>('auth_token')

  const activeWorkspaceId = useActiveWorkspaceId()

  const baseURL = (config.public.apiBase as string)
    || 'http://localhost:8080/api'

  const activeWorkspace = computed(() => {
    if (!activeWorkspaceId.value) return null

    return workspaces.value.find(
      w => String(w.id) === String(activeWorkspaceId.value),
    ) || null
  })

  const activeRole = computed<WorkspaceRole | null>(
    () => activeWorkspace.value?.role ?? null,
  )

  async function fetchWorkspaces(): Promise<Workspace[]> {
    const token = authToken.value
    const version = sessionVersion.value
    const requestVersion = ++fetchVersion.value

    if (!token) {
      workspaces.value = []
      activeWorkspaceId.value = null
      return []
    }

    workspaceError.value = null

    try {
      const data = await $fetch<unknown>('/workspaces', {
        baseURL,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        retry: 0,
      })

      if (
        version !== sessionVersion.value
        || requestVersion !== fetchVersion.value
        || token !== authToken.value
      ) {
        return []
      }

      if (!Array.isArray(data) || !data.every(isValidWorkspace)) {
        throw new Error('Resposta de workspaces inválida.')
      }

      workspaces.value = data

      if (
        activeWorkspaceId.value
        && !workspaces.value.some(
          w => String(w.id) === String(activeWorkspaceId.value),
        )
      ) {
        activeWorkspaceId.value = null
      }

      return workspaces.value
    } catch (error) {
      if (
        version === sessionVersion.value
        && requestVersion === fetchVersion.value
        && token === authToken.value
      ) {
        workspaces.value = []
        activeWorkspaceId.value = null
        workspaceError.value = 'Não foi possível carregar os workspaces.'
      }

      console.error('Erro ao buscar workspaces:', error)
      return []
    }
  }

  async function createWorkspace(nome: string): Promise<Workspace | null> {
    if (isCreating.value || isUpdating.value) return null

    workspaceError.value = null

    const normalizedName = nome.trim()

    if (normalizedName.length < 3 || normalizedName.length > 100) {
      workspaceError.value = 'O nome deve ter entre 3 e 100 caracteres.'
      return null
    }

    const token = authToken.value
    const version = sessionVersion.value

    if (!token) {
      workspaceError.value = 'Sessão não identificada.'
      return null
    }

    isCreating.value = true

    try {
      const data = await $fetch<unknown>('/workspaces', {
        baseURL,
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: {
          nome: normalizedName,
        },
        retry: 0,
      })

      if (
        version !== sessionVersion.value
        || token !== authToken.value
      ) {
        return null
      }

      if (!isValidWorkspace(data) || data.role !== 'admin') {
        throw new Error('Resposta de criação inválida.')
      }

      // Invalidar listagens iniciadas antes da criação.
      fetchVersion.value++

      workspaces.value = [
        ...workspaces.value.filter(
          w => String(w.id) !== String(data.id),
        ),
        data,
      ].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

      return data
    } catch (error) {
      if (
        version === sessionVersion.value
        && token === authToken.value
      ) {
        const status = (error as {
          statusCode?: number
          response?: { status?: number }
        })?.statusCode
          ?? (error as { response?: { status?: number } })?.response?.status

        workspaceError.value = status === 422
          ? 'Verifique o nome informado.'
          : status === 401
            ? 'Sua sessão expirou.'
            : status === 403
              ? 'Você não possui autorização para criar o workspace.'
              : 'Não foi possível confirmar a criação. Atualize a lista antes de tentar novamente.'
      }

      return null
    } finally {
      if (
        version === sessionVersion.value
        && token === authToken.value
      ) {
        isCreating.value = false
      }
    }
  }

  async function updateWorkspace(
    workspaceId: string | number,
    nome: string,
  ): Promise<Workspace | null> {
    if (isUpdating.value || isCreating.value) return null

    workspaceError.value = null

    const target = workspaces.value.find(
      w => String(w.id) === String(workspaceId),
    )

    if (!target || target.role !== 'admin') {
      workspaceError.value = 'Você não possui permissão para editar este workspace.'
      return null
    }

    const normalizedName = nome.trim()

    if (normalizedName.length < 3 || normalizedName.length > 100) {
      workspaceError.value = 'O nome deve ter entre 3 e 100 caracteres.'
      return null
    }

    const token = authToken.value
    const version = sessionVersion.value

    if (!token) {
      workspaceError.value = 'Sessão não identificada.'
      return null
    }

    mutationSession.value = version

    try {
      const data = await $fetch<unknown>(
        `/workspaces/${encodeURIComponent(String(workspaceId))}`,
        {
          baseURL,
          method: 'PATCH',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: {
            nome: normalizedName,
          },
          retry: 0,
        },
      )

      if (
        version !== sessionVersion.value
        || token !== authToken.value
      ) {
        return null
      }

      if (
        !isValidWorkspace(data)
        || String(data.id) !== String(workspaceId)
        || data.role !== 'admin'
      ) {
        throw new Error('Resposta de edição inválida.')
      }

      fetchVersion.value++

      workspaces.value = workspaces.value
        .map(w => String(w.id) === String(data.id) ? data : w)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

      return data
    } catch (error) {
      if (
        version === sessionVersion.value
        && token === authToken.value
      ) {
        const status = (error as {
          statusCode?: number
          response?: { status?: number }
        })?.statusCode
          ?? (error as { response?: { status?: number } })?.response?.status

        workspaceError.value = status === 403
          ? 'Você não possui permissão para editar este workspace.'
          : status === 422
            ? 'Verifique o nome informado.'
            : status === 401
              ? 'Sua sessão expirou.'
              : 'Não foi possível confirmar a edição. Atualize a lista.'
      }

      return null
    } finally {
      if (mutationSession.value === version) {
        mutationSession.value = null
      }
    }
  }

  async function deleteWorkspace(
    workspaceId: string | number,
    confirmation: string,
  ): Promise<boolean> {
    if (isUpdating.value || isCreating.value) return false

    workspaceError.value = null

    const target = workspaces.value.find(
      w => String(w.id) === String(workspaceId),
    )

    if (!target || target.role !== 'admin') {
      workspaceError.value = 'Você não possui permissão para excluir este workspace.'
      return false
    }

    if (confirmation !== 'EXCLUIR') {
      workspaceError.value = 'Digite EXCLUIR para confirmar.'
      return false
    }

    const token = authToken.value
    const version = sessionVersion.value

    if (!token) {
      workspaceError.value = 'Sessão não identificada.'
      return false
    }

    mutationSession.value = version

    try {
      await $fetch(
        `/workspaces/${encodeURIComponent(String(workspaceId))}`,
        {
          baseURL,
          method: 'DELETE',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: { confirmation },
          retry: 0,
        },
      )

      if (
        version !== sessionVersion.value
        || token !== authToken.value
      ) {
        return false
      }

      fetchVersion.value++

      workspaces.value = workspaces.value.filter(
        w => String(w.id) !== String(workspaceId),
      )

      if (String(activeWorkspaceId.value) === String(workspaceId)) {
        activeWorkspaceId.value = null
      }

      return true
    } catch (error) {
      if (
        version === sessionVersion.value
        && token === authToken.value
      ) {
        const status = (error as {
          statusCode?: number
          response?: { status?: number }
        })?.statusCode
          ?? (error as { response?: { status?: number } })?.response?.status

        workspaceError.value = status === 403
          ? 'Você não possui permissão para excluir este workspace.'
          : status === 409
            ? 'Existem vínculos inconsistentes. Nenhum dado foi excluído.'
            : status === 401
              ? 'Sua sessão expirou.'
              : 'Não foi possível confirmar a exclusão. Atualize a lista.'
      }

      return false
    } finally {
      if (mutationSession.value === version) {
        mutationSession.value = null
      }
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

  function clearWorkspaceSelection(): void {
    activeWorkspaceId.value = null
  }

  return {
    workspaces,
    activeWorkspaceId,
    activeWorkspace,
    activeRole,
    isCreating,
    workspaceError,
    fetchWorkspaces,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    isUpdating,
    selectWorkspace,
    clearWorkspaceSelection,
  }
}

export function getWorkspaceHeaders(): Record<string, string> {
  const activeId = useActiveWorkspaceId().value

  if (!activeId) return {}

  return {
    'X-Workspace-Id': String(activeId),
  }
}
