export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()

  const publicRoutes = [
    '/login',
    '/cadastro',
    '/forgot-password',
    '/reset-password',
  ]

  if (publicRoutes.includes(to.path)) {
    return
  }

  if (!auth.token.value) {
    auth.clearSession()
    return navigateTo('/login')
  }

  if (!auth.user.value) {
    const version = auth.sessionVersion.value

    try {
      const user = await auth.fetchUser()

      if (!user) {
        if (auth.token.value) {
          return abortNavigation()
        }

        return navigateTo('/login')
      }
    } catch {
      if (version !== auth.sessionVersion.value) {
        return abortNavigation()
      }

      return abortNavigation(
        createError({
          statusCode: 503,
          statusMessage: 'Não foi possível validar sua sessão.',
        }),
      )
    }
  }

  const user = auth.user.value

  if (!user || user.email_verified !== true) {
    auth.clearSession()
    return navigateTo('/login')
  }

  if (to.path === '/') {
    return navigateTo('/ponte')
  }

  const role = (
    user.app_role
    || user.role_label
    || ''
  ).toLowerCase().trim()

  if (to.path.startsWith('/admin')) {
    if (role !== 'admin' && role !== 'administrador') {
      return navigateTo(auth.resolveRoleRoute(role))
    }
  }

  if (to.path.startsWith('/gestor')) {
    if (!['gestor', 'admin', 'administrador'].includes(role)) {
      return navigateTo(auth.resolveRoleRoute(role))
    }
  }

  if (to.path.startsWith('/colaborador')) {
    if (!role) {
      return navigateTo('/ponte')
    }
  }
})