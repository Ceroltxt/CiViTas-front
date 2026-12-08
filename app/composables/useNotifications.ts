import type { NotificationItem } from '~/types'
import { useNotificationApi } from '~/services/notifications'

export function useNotifications() {
  const api = useNotificationApi()
  const token = useCookie<string | null>('auth_token')
  const workspaceId = useActiveWorkspaceId()
  const sessionVersion = useState<number>(
    'auth_session_version',
    () => 0,
  )

  const items = useState<NotificationItem[]>(
    'notifications_items',
    () => [],
  )

  const unreadCount = useState<number>(
    'notifications_unread_count',
    () => 0,
  )

  const currentPage = useState<number>(
    'notifications_current_page',
    () => 0,
  )

  const lastPage = useState<number>(
    'notifications_last_page',
    () => 1,
  )

  const isLoading = useState<boolean>(
    'notifications_loading',
    () => false,
  )

  const isUpdating = useState<boolean>(
    'notifications_updating',
    () => false,
  )

  const error = useState<string | null>(
    'notifications_error',
    () => null,
  )

  const generation = useState<number>(
    'notifications_generation',
    () => 0,
  )

  const owner = useState<string>(
    'notifications_context',
    () => '',
  )

  const context = computed(() =>
    token.value && workspaceId.value
      ? `${sessionVersion.value}:${workspaceId.value}`
      : '',
  )

  const hasMore = computed(() =>
    currentPage.value > 0 &&
    currentPage.value < lastPage.value,
  )

  function clear() {
    generation.value++
    items.value = []
    unreadCount.value = 0
    currentPage.value = 0
    lastPage.value = 1
    isLoading.value = false
    isUpdating.value = false
    error.value = null
    owner.value = context.value
  }

  function syncContext() {
    if (owner.value !== context.value) {
      clear()
    }
  }

  syncContext()

  watch(context, syncContext, { flush: 'sync' })

  function isCurrent(
    version: number,
    snapshot: string,
    tokenSnapshot: string | null,
  ) {
    return (
      version === generation.value &&
      snapshot === context.value &&
      tokenSnapshot === token.value
    )
  }

  async function load(append = false): Promise<boolean> {
    syncContext()

    if (
      !context.value ||
      isLoading.value ||
      isUpdating.value ||
      (append && !hasMore.value)
    ) {
      return false
    }

    const version = generation.value
    const snapshot = context.value
    const tokenSnapshot = token.value
    const page = append ? currentPage.value + 1 : 1

    isLoading.value = true
    error.value = null

    try {
      const response = await api.fetchPage(page, 20)

      if (!isCurrent(version, snapshot, tokenSnapshot)) {
        return false
      }

      const merged = append
        ? [...items.value, ...response.data]
        : response.data

      items.value = [
        ...new Map(
          merged.map(item => [item.id, item]),
        ).values(),
      ]

      unreadCount.value = response.meta.unread_count
      currentPage.value = response.meta.current_page
      lastPage.value = response.meta.last_page

      return true
    } catch {
      if (isCurrent(version, snapshot, tokenSnapshot)) {
        error.value = 'Não foi possível carregar as notificações.'
      }

      return false
    } finally {
      if (isCurrent(version, snapshot, tokenSnapshot)) {
        isLoading.value = false
      }
    }
  }

  async function refreshUnreadCount(): Promise<boolean> {
    syncContext()

    if (!context.value || isLoading.value || isUpdating.value) {
      return false
    }

    const version = generation.value
    const snapshot = context.value
    const tokenSnapshot = token.value

    isLoading.value = true

    try {
      const response = await api.fetchUnreadCount()

      if (!isCurrent(version, snapshot, tokenSnapshot)) {
        return false
      }

      unreadCount.value = response.unread_count
      return true
    } catch {
      return false
    } finally {
      if (isCurrent(version, snapshot, tokenSnapshot)) {
        isLoading.value = false
      }
    }
  }

  async function markAsRead(id: string): Promise<boolean> {
    syncContext()

    if (
      !context.value ||
      isLoading.value ||
      isUpdating.value ||
      !items.value.some(item => item.id === id && item.unread)
    ) {
      return false
    }

    const version = generation.value
    const snapshot = context.value
    const tokenSnapshot = token.value

    isUpdating.value = true
    error.value = null

    try {
      const response = await api.markAsRead(id)

      if (!isCurrent(version, snapshot, tokenSnapshot)) {
        return false
      }

      items.value = items.value.map(item =>
        item.id === id ? response.data : item,
      )

      unreadCount.value = response.unread_count
      return true
    } catch {
      if (isCurrent(version, snapshot, tokenSnapshot)) {
        error.value = 'Não foi possível marcar a notificação como lida.'
      }

      return false
    } finally {
      if (isCurrent(version, snapshot, tokenSnapshot)) {
        isUpdating.value = false
      }
    }
  }

  async function markAllAsRead(): Promise<boolean> {
    syncContext()

    if (
      !context.value ||
      isLoading.value ||
      isUpdating.value ||
      unreadCount.value === 0
    ) {
      return false
    }

    const version = generation.value
    const snapshot = context.value
    const tokenSnapshot = token.value

    isUpdating.value = true
    error.value = null

    try {
      const response = await api.markAllAsRead()

      if (!isCurrent(version, snapshot, tokenSnapshot)) {
        return false
      }

      items.value = items.value.map(item => ({
        ...item,
        unread: false,
      }))

      unreadCount.value = response.unread_count
      return true
    } catch {
      if (isCurrent(version, snapshot, tokenSnapshot)) {
        error.value = 'Não foi possível marcar todas como lidas.'
      }

      return false
    } finally {
      if (isCurrent(version, snapshot, tokenSnapshot)) {
        isUpdating.value = false
      }
    }
  }

  return {
    items,
    unreadCount,
    currentPage,
    lastPage,
    hasMore,
    isLoading,
    isUpdating,
    error,
    load,
    refreshUnreadCount,
    markAsRead,
    markAllAsRead,
    clear,
  }
}
