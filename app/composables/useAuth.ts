import { useState, useCookie, navigateTo, useRuntimeConfig } from '#imports'
import { ENDPOINTS } from '~/services/endpoints'
import { clearTasksState } from '~/composables/useTasksData'
import { clearProjectsState } from '~/composables/useUserProjects'
import { clearTeamsState } from '~/composables/useTeamsData'
import type { Workspace } from '~/composables/useWorkspace'

export interface AuthFuncionario {
  matricula: string | number
  nome: string
  sobrenome?: string
  email: string
  avatar?: string | null
  email_verified?: boolean
  pontos_totais?: number
  app_role?: 'admin' | 'gestor' | 'colaborador' | string
  role_label?: string
  cargo?: {
    id?: number | string
    nome?: string
  }
  departamento?: {
    id?: number | string
    nome?: string
  }
}

export interface LoginResponse {
  token: string
  token_type: string
  funcionario: AuthFuncionario
}

export interface LoginResult {
  success: boolean
  targetRoute?: string
  error?: string
  code?: string
}

export interface PasswordRecoveryResult {
  success: boolean
  message: string
  code?: string
}

export interface ResetPasswordData {
  email: string
  token: string
  password: string
  password_confirmation: string
}

export function useAuth() {
  const config = useRuntimeConfig()
  const tokenCookie = useCookie<string | null>('auth_token', {
    maxAge: 60 * 60 * 24 * 7, // 7 dias
    sameSite: 'lax',
  })
  const userState = useState<AuthFuncionario | null>('auth_user', () => null)
  const isLoading = useState<boolean>('auth_loading', () => false)
  const errorMessage = useState<string | null>('auth_error', () => null)

  const workspacesState = useState<Workspace[]>(
    'user_workspaces',
    () => [],
  )

  const activeWorkspaceCookie = useActiveWorkspaceId()

  const sessionVersion = useState<number>(
    'auth_session_version',
    () => 0,
  )

  const isResendingVerification = useState<boolean>(
    'auth_resending_verification',
    () => false,
  )

  const isRequestingPasswordReset = useState<boolean>(
    'auth_requesting_password_reset',
    () => false,
  )

  const isResettingPassword = useState<boolean>(
    'auth_resetting_password',
    () => false,
  )

  const workspaceCreating = useState<boolean>('workspace_creating', () => false)
  const workspaceError = useState<string | null>('workspace_error', () => null)
  const workspaceFetchVersion = useState<number>('workspace_fetch_version', () => 0)

  function clearSession(): void {
    sessionVersion.value += 1

    tokenCookie.value = null
    userState.value = null
    errorMessage.value = null

    activeWorkspaceCookie.value = null
    workspacesState.value = []

    workspaceCreating.value = false
    workspaceError.value = null
    workspaceFetchVersion.value += 1

    clearTasksState()
    clearProjectsState()
    clearTeamsState()
  }

  function resolveRoleRoute(role?: string): string {
    const normalized = (role || '').toLowerCase().trim()
    if (normalized === 'admin' || normalized === 'administrador') {
      return '/admin'
    }
    if (normalized === 'gestor') {
      return '/gestor'
    }
    if (normalized === 'colaborador') {
      return '/colaborador'
    }
    return '/login'
  }

  async function login(
    emailVal: string,
    passwordVal: string,
  ): Promise<LoginResult> {
    if (isLoading.value) {
      return {
        success: false,
        code: 'REQUEST_IN_PROGRESS',
        error: 'Já existe uma solicitação em andamento.',
      }
    }

    isLoading.value = true
    errorMessage.value = null

    const version = sessionVersion.value
    try {
      const baseURL = (config.public.apiBase as string)
        || 'http://localhost:8080/api'

      const res = await $fetch<LoginResponse>(ENDPOINTS.login, {
        method: 'POST',
        baseURL,
        body: {
          email: emailVal.trim().toLowerCase(),
          password: passwordVal,
          device_name: 'civitas-web',
        },
        headers: {
          Accept: 'application/json',
        },
        retry: 0,
      })
      if (version !== sessionVersion.value) {
        return {
          success: false,
          code: 'SESSION_CHANGED',
          error: 'A sessão foi alterada. Tente novamente.',
        }
      }

      if (!res?.token || !res?.funcionario) {
        throw new Error(
          'Resposta inválida do servidor de autenticação.',
        )
      }

      if (res.funcionario.email_verified !== true) {
        throw new Error(
          'O servidor não confirmou a verificação do e-mail.',
        )
      }

      clearSession()

      tokenCookie.value = res.token
      userState.value = res.funcionario

      return {
        success: true,
        targetRoute: '/ponte',
      }
    } catch (err: any) {
      const status = err?.statusCode || err?.response?.status
      const backendCode = err?.data?.code

      let message = 'Não foi possível realizar o login. Tente novamente.'
      let code = 'LOGIN_FAILED'

      if (status === 403 && backendCode === 'EMAIL_NOT_VERIFIED') {
        message = 'Confirme seu e-mail antes de realizar o login.'
        code = 'EMAIL_NOT_VERIFIED'
      } else if (status === 429) {
        message = 'Muitas tentativas. Aguarde antes de tentar novamente.'
        code = 'RATE_LIMITED'
      } else if (status === 401 || status === 422) {
        message = 'E-mail ou senha incorretos.'
        code = 'INVALID_CREDENTIALS'
      } else if (status === 403) {
        message = 'Não foi possível autorizar seu acesso.'
        code = 'ACCESS_DENIED'
      } else if (!status) {
        message = 'Não foi possível concluir a comunicação com o servidor.'
        code = 'CONNECTION_ERROR'
      } else if (status >= 500) {
        message = 'Servidor temporariamente indisponível. Tente novamente.'
        code = 'SERVER_ERROR'
      }
      if (version !== sessionVersion.value) {
        return {
          success: false,
          code: 'SESSION_CHANGED',
          error: 'A sessão foi alterada. Tente novamente.',
        }
      }

      errorMessage.value = message

      return {
        success: false,
        error: message,
        code,
      }
    } finally {
      isLoading.value = false
    }
  }

  async function logout() {
    const token = tokenCookie.value

    clearSession()

    const version = sessionVersion.value

    try {
      if (token) {
        const baseURL = (config.public.apiBase as string)
          || 'http://localhost:8080/api'

        await $fetch(ENDPOINTS.logout, {
          method: 'POST',
          baseURL,
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          retry: 0,
          timeout: 5000,
        })
      }
    } catch {
      // A sessão local já foi encerrada.
    } finally {
      if (version === sessionVersion.value) {
        await navigateTo('/login')
      }
    }
  }

  async function fetchUser(): Promise<AuthFuncionario | null> {
    const token = tokenCookie.value

    if (!token) {
      clearSession()
      return null
    }

    const version = sessionVersion.value

    try {
      const baseURL = (config.public.apiBase as string)
        || 'http://localhost:8080/api'

      const res = await $fetch<AuthFuncionario>(ENDPOINTS.meAuth, {
        baseURL,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        retry: 0,
      })

      if (
        version !== sessionVersion.value
        || token !== tokenCookie.value
      ) {
        return null
      }

      if (
        !res?.matricula
        || !res.email
        || res.email_verified !== true
      ) {
        clearSession()
        return null
      }

      userState.value = res

      return userState.value
    } catch (err: any) {
      if (version !== sessionVersion.value) {
        return null
      }

      const status = err?.statusCode || err?.response?.status

      if (status === 401 || status === 403) {
        clearSession()
        return null
      }

      throw err
    }
  }

  async function register(data: {
    nome: string
    email: string
    password: string
    sobrenome?: string
  }): Promise<{ success: boolean; error?: string }> {
    isLoading.value = true
    errorMessage.value = null

    try {
      const baseURL = (config.public.apiBase as string)
        || 'http://localhost:8080/api'

      await $fetch(ENDPOINTS.register, {
        method: 'POST',
        baseURL,
        body: {
          nome: data.nome.trim(),
          email: data.email.trim().toLowerCase(),
          password: data.password,
          sobrenome: data.sobrenome?.trim() || undefined,
        },
        headers: {
          Accept: 'application/json',
        },
      })

      return { success: true }
    } catch (err: any) {
      let message = 'Não foi possível realizar o cadastro.'

      const status = err?.statusCode
        || err?.response?.status

      if (status === 429) {
        message = 'Muitas tentativas. Aguarde antes de tentar novamente.'
      } else if (status === 422 && err?.data?.errors) {
        message = Object.values(err.data.errors)
          .flat()
          .join(' ')
      } else if (status === 422 && err?.data?.message) {
        message = err.data.message
      }

      errorMessage.value = message

      return {
        success: false,
        error: message,
      }
    } finally {
      isLoading.value = false
    }
  }

  async function resendVerification(emailVal: string): Promise<{
    success: boolean
    message: string
  }> {
    if (isResendingVerification.value) {
      return {
        success: false,
        message: 'Já existe uma solicitação em andamento.',
      }
    }

    const email = emailVal.trim().toLowerCase()

    if (!email) {
      return {
        success: false,
        message: 'Informe um endereço de e-mail.',
      }
    }

    isResendingVerification.value = true

    try {
      const baseURL = (config.public.apiBase as string)
        || 'http://localhost:8080/api'

      await $fetch(ENDPOINTS.resendVerification, {
        method: 'POST',
        baseURL,
        body: {
          email,
        },
        headers: {
          Accept: 'application/json',
        },
        retry: 0,
      })

      return {
        success: true,
        message:
          'Se o e-mail estiver cadastrado e ainda não tiver sido confirmado, um novo link de confirmação será enviado.',
      }
    } catch (err: any) {
      const status = err?.statusCode || err?.response?.status

      let message = 'Não foi possível solicitar o reenvio. Tente novamente.'

      if (status === 429) {
        message = 'Muitas solicitações. Aguarde antes de tentar novamente.'
      } else if (status === 422) {
        message = 'Informe um endereço de e-mail válido.'
      }

      return {
        success: false,
        message,
      }
    } finally {
      isResendingVerification.value = false
    }
  }

  async function forgotPassword(
    emailVal: string,
  ): Promise<PasswordRecoveryResult> {
    if (isRequestingPasswordReset.value) {
      return {
        success: false,
        code: 'REQUEST_IN_PROGRESS',
        message: 'Já existe uma solicitação em andamento.',
      }
    }

    const email = emailVal.trim().toLowerCase()

    if (!email) {
      return {
        success: false,
        code: 'INVALID_EMAIL',
        message: 'Informe um endereço de e-mail.',
      }
    }

    isRequestingPasswordReset.value = true

    try {
      const baseURL = (config.public.apiBase as string)
        || 'http://localhost:8080/api'

      await $fetch(ENDPOINTS.forgotPassword, {
        method: 'POST',
        baseURL,
        body: {
          email,
        },
        headers: {
          Accept: 'application/json',
        },
        retry: 0,
      })

      return {
        success: true,
        message:
          'Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.',
      }
    } catch (err: any) {
      const status = err?.statusCode || err?.response?.status

      let message = 'Não foi possível solicitar a recuperação de senha.'
      let code = 'RECOVERY_FAILED'

      if (status === 429) {
        message = 'Muitas solicitações. Aguarde antes de tentar novamente.'
        code = 'RATE_LIMITED'
      } else if (status === 422) {
        message = 'Informe um endereço de e-mail válido.'
        code = 'INVALID_EMAIL'
      } else if (!status) {
        message = 'Não foi possível conectar ao servidor.'
        code = 'CONNECTION_ERROR'
      } else if (status >= 500) {
        message = 'Servidor temporariamente indisponível.'
        code = 'SERVER_ERROR'
      }

      return {
        success: false,
        message,
        code,
      }
    } finally {
      isRequestingPasswordReset.value = false
    }
  }

  async function resetPassword(
    data: ResetPasswordData,
  ): Promise<PasswordRecoveryResult> {
    if (isResettingPassword.value) {
      return {
        success: false,
        code: 'REQUEST_IN_PROGRESS',
        message: 'Já existe uma solicitação em andamento.',
      }
    }

    const email = data.email.trim().toLowerCase()
    const token = data.token.trim()

    if (!email || !token) {
      return {
        success: false,
        code: 'INVALID_RESET_LINK',
        message: 'Link de recuperação inválido. Solicite um novo link.',
      }
    }

    if (data.password.length < 8) {
      return {
        success: false,
        code: 'INVALID_PASSWORD',
        message: 'A senha deve possuir pelo menos 8 caracteres.',
      }
    }

    if (data.password !== data.password_confirmation) {
      return {
        success: false,
        code: 'PASSWORD_MISMATCH',
        message: 'As senhas informadas não correspondem.',
      }
    }

    isResettingPassword.value = true

    const version = sessionVersion.value
    try {
      const baseURL = (config.public.apiBase as string)
        || 'http://localhost:8080/api'

      await $fetch(ENDPOINTS.resetPassword, {
        method: 'POST',
        baseURL,
        body: {
          email,
          token,
          password: data.password,
          password_confirmation: data.password_confirmation,
        },
        headers: {
          Accept: 'application/json',
        },
        retry: 0,
      })

      if (version === sessionVersion.value) {
        clearSession()
      }

      return {
        success: true,
        message: 'Senha redefinida com sucesso. Realize o login novamente.',
      }
    } catch (err: any) {
      const status = err?.statusCode || err?.response?.status
      const errors = err?.data?.errors

      let message = 'Não foi possível redefinir sua senha.'
      let code = 'RESET_FAILED'

      if (status === 429) {
        message = 'Muitas tentativas. Aguarde antes de tentar novamente.'
        code = 'RATE_LIMITED'
      } else if (status === 422) {
        if (errors?.password) {
          message = 'A nova senha não atende aos requisitos necessários.'
          code = 'INVALID_PASSWORD'
        } else {
          message = 'Link inválido ou expirado. Solicite um novo link.'
          code = 'INVALID_RESET_LINK'
        }
      } else if (!status) {
        message = 'Não foi possível conectar ao servidor.'
        code = 'CONNECTION_ERROR'
      } else if (status >= 500) {
        message = 'Servidor temporariamente indisponível.'
        code = 'SERVER_ERROR'
      }

      return {
        success: false,
        message,
        code,
      }
    } finally {
      isResettingPassword.value = false
    }
  }

  return {
    token: tokenCookie,
    user: userState,
    isLoading,
    isResendingVerification,
    isRequestingPasswordReset,
    isResettingPassword,
    errorMessage,
    login,
    register,
    resendVerification,
    forgotPassword,
    resetPassword,
    logout,
    fetchUser,
    resolveRoleRoute,
    clearSession,
    sessionVersion,
  }
}
