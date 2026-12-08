export function useProfileName() {
  const auth = useAuth()
  const config = useRuntimeConfig()

  const firstName = ref('')
  const lastName = ref('')
  const profileError = ref('')
  const profileSuccess = ref('')

  const isSavingProfile = useState(
    'profile_name_updating',
    () => false,
  )

  watch(
    () => [
      auth.user.value?.matricula,
      auth.user.value?.nome,
      auth.user.value?.sobrenome,
    ],
    () => {
      firstName.value = auth.user.value?.nome ?? ''
      lastName.value = auth.user.value?.sobrenome ?? ''
    },
    { immediate: true },
  )

  const hasNameChanges = computed(() =>
    firstName.value.trim() !== (auth.user.value?.nome ?? '') ||
    lastName.value.trim() !== (auth.user.value?.sobrenome ?? '')
  )

  async function saveProfileName(): Promise<void> {
    if (isSavingProfile.value) return

    profileError.value = ''
    profileSuccess.value = ''

    const nome = firstName.value.trim()
    const sobrenome = lastName.value.trim()

    if (!nome || nome.length > 100 || sobrenome.length > 100) {
      profileError.value = 'Informe um nome valido, com ate 100 caracteres por campo.'
      return
    }

    if (!hasNameChanges.value) return

    const token = auth.token.value
    const version = auth.sessionVersion.value
    const matricula = auth.user.value?.matricula

    if (!token || matricula == null) {
      profileError.value = 'Sessao invalida. Entre novamente.'
      return
    }

    const sameSession = () =>
      auth.sessionVersion.value === version &&
      auth.token.value === token &&
      auth.user.value?.matricula === matricula

    isSavingProfile.value = true

    try {
      const response = await $fetch<{
        nome: string
        sobrenome: string
        message: string
      }>('/auth/profile', {
        baseURL: String(
          config.public.apiBase || 'http://localhost:8080/api'
        ),
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: { nome, sobrenome },
        retry: 0,
        timeout: 15000,
      })

      if (!sameSession() || !auth.user.value) return

      auth.user.value = {
        ...auth.user.value,
        nome: response.nome,
        sobrenome: response.sobrenome,
      }

      firstName.value = response.nome
      lastName.value = response.sobrenome

      profileSuccess.value = 'Nome atualizado com sucesso!'
    } catch (error: any) {
      if (!sameSession()) return

      const status = error?.statusCode || error?.response?.status

      if (status === 429) {
        profileError.value = 'Muitas tentativas. Aguarde um minuto.'
      } else if (status === 422) {
        profileError.value = 'Verifique os campos de nome e sobrenome.'
      } else if (status === 401 || status === 403) {
        profileError.value = 'Sessao invalida ou acesso nao autorizado.'
      } else {
        profileError.value = 'Nao foi possivel salvar o nome. Tente novamente.'
      }
    } finally {
      isSavingProfile.value = false
    }
  }

  return {
    firstName,
    lastName,
    profileError,
    profileSuccess,
    isSavingProfile,
    hasNameChanges,
    saveProfileName,
  }
}
