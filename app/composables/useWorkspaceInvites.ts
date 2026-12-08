import type { WorkspaceRole } from '~/composables/useWorkspace'

export interface WorkspaceMember {
  id: number
  nome: string
  sobrenome: string
  email: string
  avatar?: string | null
  role: WorkspaceRole
  joined_at: string | null
}

export interface WorkspaceInvite {
  id: number
  workspace_id: number
  email: string
  role: WorkspaceRole
  expires_at: string
  accepted_at: string | null
  declined_at: string | null
  revoked_at: string | null
  invited_by: number | null
  created_at: string
  workspace?: {
    id: number
    nome: string
  }
}

export interface InviteResponse {
  message: string
  email_sent: boolean
  invite: WorkspaceInvite
}

export type InviteStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'revoked'
  | 'expired'

export function getInviteStatus(
  invite: WorkspaceInvite
): InviteStatus {
  if (invite.accepted_at) return 'accepted'
  if (invite.declined_at) return 'declined'
  if (invite.revoked_at) return 'revoked'

  if (new Date(invite.expires_at).getTime() <= Date.now()) {
    return 'expired'
  }

  return 'pending'
}

export function useWorkspaceInvites() {
  const config = useRuntimeConfig()
  const token = useCookie<string | null>('auth_token')
  const sessionVersion = useState<number>('auth_session_version')
  const { activeWorkspaceId } = useWorkspace()

  function getWorkspaceHeaders(): Record<string, string> {
    const id = activeWorkspaceId.value

    if (!id) {
      throw new Error('Nenhum workspace selecionado.')
    }

    return {
      'X-Workspace-Id': String(id)
    }
  }

  const baseURL = String(
    config.public.apiBase || 'http://localhost:8080/api'
  ).replace(/\/+$/, '')

  async function request<T>(
    path: string,
    method: 'GET' | 'POST' | 'DELETE' = 'GET',
    scoped = false,
    body?: Record<string, unknown>
  ): Promise<T> {
    const currentToken = token.value
    const currentSession = sessionVersion.value

    if (!currentToken) {
      throw new Error('Sessao nao autenticada.')
    }

    const workspaceHeaders = scoped
      ? getWorkspaceHeaders()
      : {}

    const workspaceSnapshot = JSON.stringify(workspaceHeaders)

    const result = await $fetch<T>(`${baseURL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${currentToken}`,
        ...workspaceHeaders
      },
      body,
      retry: 0
    })

    if (
      token.value !== currentToken ||
      sessionVersion.value !== currentSession ||
      (
        scoped &&
        JSON.stringify(getWorkspaceHeaders()) !== workspaceSnapshot
      )
    ) {
      throw new Error('O contexto da sessao foi alterado.')
    }

    return result
  }

  function fetchMembers() {
    return request<WorkspaceMember[]>(
      '/workspace/members',
      'GET',
      true
    )
  }

  function removeMember(id: number) {
    return request<{ message: string }>(
      `/workspace/members/${id}`,
      'DELETE',
      true
    )
  }

  function fetchInvites() {
    return request<WorkspaceInvite[]>(
      '/invites',
      'GET',
      true
    )
  }

  function fetchReceivedInvites() {
    return request<WorkspaceInvite[]>(
      '/invites/received'
    )
  }

  function sendInvite(email: string, role: WorkspaceRole) {
    return request<InviteResponse>(
      '/invites',
      'POST',
      true,
      {
        email: email.trim().toLowerCase(),
        role
      }
    )
  }

  function revokeInvite(id: number) {
    return request<{ message: string }>(
      `/invites/${id}`,
      'DELETE',
      true
    )
  }

  function acceptInvite(id: number) {
    return request<{ message: string }>(
      `/invites/${id}/accept`,
      'POST'
    )
  }

  function declineInvite(id: number) {
    return request<{ message: string }>(
      `/invites/${id}/decline`,
      'POST'
    )
  }

  return {
    fetchMembers,
    removeMember,
    fetchInvites,
    fetchReceivedInvites,
    sendInvite,
    revokeInvite,
    acceptInvite,
    declineInvite
  }
}
