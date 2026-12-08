import { ENDPOINTS } from './endpoints'
import {
  notificationPageSchema,
  notificationUnreadSchema,
  notificationReadSchema,
  notificationReadAllSchema,
} from '~/schemas'
import type { Schema } from '~/utils/validation'

export function useNotificationApi() {
  const config = useRuntimeConfig()
  const token = useCookie<string | null>('auth_token')
  const workspaceId = useActiveWorkspaceId()
  const sessionVersion = useState<number>(
    'auth_session_version',
    () => 0,
  )

  const baseURL = String(
    config.public.apiBase || 'http://localhost:8080/api',
  ).replace(/\/+$/, '')

  async function request<T>(
    path: string,
    schema: Schema<T>,
    method: 'GET' | 'PATCH' = 'GET',
    query?: Record<string, unknown>,
  ): Promise<T> {
    const currentToken = token.value
    const currentWorkspace = workspaceId.value
    const currentSession = sessionVersion.value

    if (!currentToken || !currentWorkspace) {
      throw new Error('Sessao ou workspace indisponivel.')
    }

    const raw = await $fetch<unknown>(path, {
      baseURL,
      method,
      query,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${currentToken}`,
        'X-Workspace-Id': currentWorkspace,
      },
      retry: 0,
    })

    if (
      token.value !== currentToken ||
      workspaceId.value !== currentWorkspace ||
      sessionVersion.value !== currentSession
    ) {
      throw new Error('O contexto da sessao foi alterado.')
    }

    return schema.parse(raw, path)
  }

  function fetchPage(page = 1, perPage = 20) {
    return request(
      ENDPOINTS.notifications,
      notificationPageSchema,
      'GET',
      {
        page,
        per_page: perPage,
      },
    )
  }

  function fetchUnreadCount() {
    return request(
      ENDPOINTS.notificationsUnreadCount,
      notificationUnreadSchema,
    )
  }

  function markAsRead(id: string) {
    return request(
      `${ENDPOINTS.notifications}/${encodeURIComponent(id)}/read`,
      notificationReadSchema,
      'PATCH',
    )
  }

  function markAllAsRead() {
    return request(
      ENDPOINTS.notificationsReadAll,
      notificationReadAllSchema,
      'PATCH',
    )
  }

  return {
    fetchPage,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
  }
}
