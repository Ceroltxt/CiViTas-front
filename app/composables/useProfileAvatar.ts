export function useProfileAvatar() {
  const auth = useAuth()
  const config = useRuntimeConfig()

  const isUpdatingAvatar = useState(
    'profile_avatar_updating',
    () => false,
  )

  const avatarError = ref('')
  const avatarSuccess = ref('')

  async function updateAvatar(file: File | null): Promise<boolean> {
    if (isUpdatingAvatar.value) return false

    avatarError.value = ''
    avatarSuccess.value = ''

    const token = auth.token.value
    const version = auth.sessionVersion.value
    const matricula = auth.user.value?.matricula

    if (!token || matricula == null) {
      avatarError.value = 'Sessão inválida. Entre novamente.'
      return false
    }

    if (file) {
      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/gif',
      ]

      if (!allowedTypes.includes(file.type)) {
        avatarError.value = 'Selecione uma imagem JPG, PNG ou GIF.'
        return false
      }

      if (file.size > 2 * 1024 * 1024) {
        avatarError.value = 'A imagem deve ter no máximo 2 MB.'
        return false
      }
    }

    const sameSession = () =>
      auth.sessionVersion.value === version &&
      auth.token.value === token &&
      auth.user.value?.matricula === matricula

    isUpdatingAvatar.value = true

    try {
      const body = file ? new FormData() : undefined

      if (file && body) {
        body.append('avatar', file)
      }

      const response = await $fetch<{
        avatar: string | null
        message: string
      }>('/auth/avatar', {
        baseURL: String(
          config.public.apiBase || 'http://localhost:8080/api'
        ),
        method: file ? 'POST' : 'DELETE',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
        retry: 0,
        timeout: 30000,
      })

      if (!sameSession() || !auth.user.value) {
        return false
      }

      auth.user.value = {
        ...auth.user.value,
        avatar: response.avatar,
      }

      avatarSuccess.value = file
        ? 'Foto de perfil atualizada com sucesso.'
        : 'Foto de perfil removida com sucesso.'

      return true
    } catch (error: any) {
      if (!sameSession()) return false

      const status = error?.statusCode || error?.response?.status

      if (status === 429) {
        avatarError.value = 'Muitas tentativas. Aguarde um minuto.'
      } else if (status === 422) {
        avatarError.value = 'Imagem inválida ou acima dos limites permitidos.'
      } else if (status === 401 || status === 403) {
        avatarError.value = 'Sessão inválida ou acesso não autorizado.'
      } else {
        avatarError.value = 'Não foi possível atualizar a foto. Tente novamente.'
      }

      return false
    } finally {
      isUpdatingAvatar.value = false
    }
  }

  async function uploadAvatar(file: File) {
    return updateAvatar(file)
  }

  async function removeAvatar(): Promise<void> {
    await updateAvatar(null)
  }

  return {
    isUpdatingAvatar,
    avatarError,
    avatarSuccess,
    uploadAvatar,
    removeAvatar,
  }
}
