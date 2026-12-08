export function useProfilePassword() {
  const auth = useAuth()
  const config = useRuntimeConfig()

  const isPasswordOpen = ref(false)
  const isSavingPassword = ref(false)
  const currentPassword = ref('')
  const newPassword = ref('')
  const confirmPassword = ref('')
  const passwordError = ref('')
  const passwordSuccess = ref('')

  function clearFields() {
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    passwordError.value = ''
  }

  function openPasswordModal() {
    if (isSavingPassword.value) return
    clearFields()
    passwordSuccess.value = ''
    isPasswordOpen.value = true
  }

  watch(isPasswordOpen, (open) => {
    if (!open) clearFields()
  })

  watch(() => auth.sessionVersion.value, () => {
    clearFields()
    passwordSuccess.value = ''
    isPasswordOpen.value = false
  })

  onScopeDispose(clearFields)

  async function savePassword() {
    if (isSavingPassword.value) return

    passwordError.value = ''
    passwordSuccess.value = ''

    if (!currentPassword.value) {
      passwordError.value = 'Informe a senha atual.'
      return
    }

    if (Array.from(newPassword.value).length < 8) {
      passwordError.value = 'A nova senha deve ter pelo menos 8 caracteres.'
      return
    }

    if (
      new TextEncoder().encode(newPassword.value).length > 72 ||
      newPassword.value.includes('\0')
    ) {
      passwordError.value = 'A nova senha deve ter ate 72 bytes e nao conter caracteres nulos.'
      return
    }

    if (newPassword.value === currentPassword.value) {
      passwordError.value = 'A nova senha deve ser diferente da atual.'
      return
    }

    if (newPassword.value !== confirmPassword.value) {
      passwordError.value = 'A confirmacao de senha nao confere.'
      return
    }

    const token = auth.token.value
    const version = auth.sessionVersion.value
    const matricula = auth.user.value?.matricula

    if (!token || !matricula) {
      passwordError.value = 'Sessao invalida. Entre novamente.'
      return
    }

    const sameSession = () =>
      auth.token.value === token &&
      auth.sessionVersion.value === version &&
      auth.user.value?.matricula === matricula

    isSavingPassword.value = true

    try {
      await $fetch('/auth/password', {
        baseURL: config.public.apiBase || 'http://localhost:8080/api',
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        body: {
          current_password: currentPassword.value,
          password: newPassword.value,
          password_confirmation: confirmPassword.value,
        },
        retry: 0,
        timeout: 15000,
      })

      if (!sameSession()) return

      clearFields()
      isPasswordOpen.value = false
      passwordSuccess.value = 'Senha alterada com sucesso!'
    } catch (error: unknown) {
      if (!sameSession()) return

      const err = error as {
        statusCode?: number
        status?: number
        data?: {
          errors?: Record<string, string[]>
        }
      }

      const status = err.statusCode ?? err.status

      if (status === 422) {
        passwordError.value =
          err.data?.errors?.current_password?.[0] ??
          err.data?.errors?.password?.[0] ??
          'Confira os campos informados.'
      } else if (status === 429) {
        passwordError.value = 'Muitas tentativas. Aguarde um minuto.'
      } else if (status === 401 || status === 403) {
        passwordError.value = 'Sessao invalida ou acesso nao autorizado.'
      } else {
        passwordError.value = 'Nao foi possivel confirmar a alteracao da senha.'
      }
    } finally {
      isSavingPassword.value = false
    }
  }

  return {
    isPasswordOpen,
    isSavingPassword,
    currentPassword,
    newPassword,
    confirmPassword,
    passwordError,
    passwordSuccess,
    openPasswordModal,
    savePassword,
  }
}