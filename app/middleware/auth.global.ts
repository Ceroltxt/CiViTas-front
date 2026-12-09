export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  const workspace = useWorkspace()

const isPublicRoute =
  to.path === "/" ||
  to.path === "/login" ||
  to.path === "/cadastro" ||
  to.path === "/forgot-password" ||
  to.path === "/reset-password";

if (isPublicRoute) {
  return;
}

  if (!auth.token.value) {
    auth.clearSession()
    return navigateTo('/login')
  }

  const version = auth.sessionVersion.value

  if (!auth.user.value) {
    try {
      const user = await auth.fetchUser()

      if (version !== auth.sessionVersion.value) {
        return abortNavigation()
      }

      if (!user) {
        return auth.token.value
          ? abortNavigation()
          : navigateTo('/login')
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

  if (to.path === '/ponte') return

  if (!workspace.activeWorkspaceId.value) {
    return navigateTo('/ponte')
  }

  await workspace.fetchWorkspaces()

  if (version !== auth.sessionVersion.value) {
    return abortNavigation()
  }

  if (!workspace.activeWorkspace.value) {
    return navigateTo('/ponte')
  }

  const role = workspace.activeRole.value

  if (!role) {
    return navigateTo('/ponte')
  }

  const routeRole = to.path.split('/')[1]

  if (
    ['admin', 'gestor', 'colaborador'].includes(routeRole || '')
    && routeRole !== role
  ) {
    return navigateTo(auth.resolveRoleRoute(role))
  }
})
