import { reactive } from 'vue'
import type { UserSummary } from '~/types'

export function useCurrentUser(): UserSummary {
  const auth = useAuth()

  return reactive<UserSummary>({
    get id() {
      return String(auth.user.value?.matricula ?? '')
    },

    get name() {
      const user = auth.user.value

      if (!user) return ''

      return [user.nome, user.sobrenome]
        .filter(Boolean)
        .join(' ') || user.email
    },

    get role() {
      const user = auth.user.value

      return user?.role_label || user?.app_role || ''
    },

    get avatar() {
      return ''
    },
  })
}