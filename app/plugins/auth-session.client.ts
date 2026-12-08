export default defineNuxtPlugin((nuxtApp) => {
  const auth = useAuth()

  function readTokenCookie(): string {
    return document.cookie
      .split(';')
      .map(value => value.trim())
      .find(value => value.startsWith('auth_token=')) || ''
  }

  let previousToken = readTokenCookie()
  let reloading = false

  function verifySession() {
    if (reloading) return

    const currentToken = readTokenCookie()

    if (currentToken === previousToken) return

    reloading = true
    window.location.replace(currentToken ? '/ponte' : '/login')
  }

  watch(auth.sessionVersion, () => {
    previousToken = readTokenCookie()
  }, { flush: 'post' })

  nuxtApp.hook('app:mounted', () => {
    previousToken = readTokenCookie()

    window.addEventListener('focus', verifySession)
    document.addEventListener('visibilitychange', verifySession)

    const timer = window.setInterval(verifySession, 1000)

    if (import.meta.hot) {
      import.meta.hot.dispose(() => {
        window.clearInterval(timer)
        window.removeEventListener('focus', verifySession)
        document.removeEventListener('visibilitychange', verifySession)
      })
    }
  })
})