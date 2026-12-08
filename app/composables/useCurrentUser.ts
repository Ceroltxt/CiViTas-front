import { reactive } from 'vue'
import type { UserSummary } from '~/types'

export function useCurrentUser(): UserSummary {
  const auth = useAuth()
  const workspace = useWorkspace()

  const roleLabels = {
    admin: 'Admin',
    gestor: 'Gestor',
    colaborador: 'Colaborador',
  } as const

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
      const role = workspace.activeRole.value

      return role ? roleLabels[role] : ''
    },

    get avatar() {
      return auth.user.value?.avatar ?? ''
    },
  })
}
