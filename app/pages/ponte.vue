<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, computed } from 'vue'
import { navigateTo } from '#imports'
import { useAuth } from '~/composables/useAuth'
import { useWorkspace } from '~/composables/useWorkspace'
import { useWorkspaceInvites } from '~/composables/useWorkspaceInvites'
import type { WorkspaceInvite } from '~/composables/useWorkspaceInvites'
import { clearTasksState, } from '~/composables/useTasksData'
import { clearProjectsState, } from '~/composables/useUserProjects'
import { clearTeamsState } from '~/composables/useTeamsData'

definePageMeta({
  layout: 'blank',
})

interface LastAccessEntry {
  id: string | number
  project: string
  role: string
  icon: string
  iconClass: string
  badgeClass: string
  date: string
  at?: string
}

const colorMode = useColorMode()
const auth = useAuth()
const { logout } = auth

const lastAccessKey = computed(() => {
  const id = auth.user.value?.matricula

  return id
    ? `civitas-ponte-last-access:${id}`
    : null
})
const {
  workspaces: myWorkspaces,
  fetchWorkspaces,
  selectWorkspace,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  isUpdating,
  isCreating,
  workspaceError,
} = useWorkspace()

const toast = useToast()

const {
  fetchReceivedInvites,
  acceptInvite,
  declineInvite,
} = useWorkspaceInvites()

const receivedInvites = ref<WorkspaceInvite[]>([])
const invitesLoading = ref(false)
const invitesError = ref('')
const processingInvite = ref<number | null>(null)

let inviteGeneration = 0
let bridgeMounted = true

function inviteContextValid(version: number, generation: number) {
  return bridgeMounted
    && version === auth.sessionVersion.value
    && generation === inviteGeneration
}

async function loadReceivedInvites() {
  const version = auth.sessionVersion.value
  const generation = ++inviteGeneration

  invitesLoading.value = true
  invitesError.value = ''

  try {
    const data = await fetchReceivedInvites()

    if (!inviteContextValid(version, generation)) return

    receivedInvites.value = data
  } catch {
    if (inviteContextValid(version, generation)) {
      invitesError.value = 'Não foi possível carregar os convites.'
    }
  } finally {
    if (inviteContextValid(version, generation)) {
      invitesLoading.value = false
    }
  }
}

async function respondToInvite(
  invite: WorkspaceInvite,
  accept: boolean,
) {
  if (
    processingInvite.value !== null
    || invitesLoading.value
    || isCreating.value
    || isUpdating.value
    || isLoading.value
  ) return

  const version = auth.sessionVersion.value
  const generation = inviteGeneration

  processingInvite.value = invite.id
  invitesError.value = ''

  try {
    if (accept) {
      await acceptInvite(invite.id)
    } else {
      await declineInvite(invite.id)
    }

    if (!inviteContextValid(version, generation)) return

    receivedInvites.value = receivedInvites.value.filter(
      item => item.id !== invite.id,
    )

    toast.add({
      title: accept ? 'Convite aceito!' : 'Convite recusado.',
      description: accept
        ? 'Seu acesso ao workspace foi concedido.'
        : 'O convite foi removido da sua lista.',
      color: 'success',
    })

    if (accept) {
      await reloadWorkspaces()
    }

    if (!inviteContextValid(version, generation)) return

    await loadReceivedInvites()
  } catch (error) {
    if (!inviteContextValid(version, generation)) return

    const err = error as {
      statusCode?: number
      response?: { status?: number }
    }

    const status = err?.statusCode ?? err?.response?.status

    await loadReceivedInvites()

    if (!bridgeMounted || version !== auth.sessionVersion.value) return

    invitesError.value = status === 404 || status === 409
      ? 'Este convite não está mais disponível.'
      : 'Não foi possível confirmar a operação. Atualize a lista.'
  } finally {
    if (bridgeMounted && version === auth.sessionVersion.value) {
      processingInvite.value = null
    }
  }
}

function formatInviteDate(value: string) {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? 'Não informada'
    : date.toLocaleDateString('pt-BR')
}

watch(auth.sessionVersion, () => {
  inviteGeneration++
  receivedInvites.value = []
  invitesLoading.value = false
  processingInvite.value = null
  invitesError.value = ''
}, { flush: 'sync' })

onBeforeUnmount(() => {
  bridgeMounted = false
  inviteGeneration++
})

const currentUser = ref({ name: 'Usuário' })

const isLoading = ref(true)
const lastAccess = ref<LastAccessEntry[]>([])

onMounted(async () => {
  const version = auth.sessionVersion.value

  try {
    const user = auth.user.value || await auth.fetchUser()

    if (version !== auth.sessionVersion.value) return

    if (!user) {
      await navigateTo('/login')
      return
    }

    currentUser.value = {
      name: [user.nome, user.sobrenome]
        .filter(Boolean)
        .join(' '),
    }

    await Promise.all([
      fetchWorkspaces(),
      loadReceivedInvites(),
    ])

    if (version !== auth.sessionVersion.value) return

    lastAccess.value = readLastAccess()
  } catch {
    if (version === auth.sessionVersion.value) {
      myWorkspaces.value = []
      lastAccess.value = []
    }
  } finally {
    isLoading.value = false
  }
})

function toggleTheme() {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}

function handleLogout() {
  logout()
}

function formatAccessDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Acesso recente'
  const now = new Date()
  const sameDay = date.toDateString() === now.toDateString()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (sameDay) return `Hoje, ${time}`
  if (date.toDateString() === yesterday.toDateString()) return `Ontem, ${time}`
  return date.toLocaleDateString('pt-BR')
}

function readLastAccess(): LastAccessEntry[] {
  if (import.meta.server || !lastAccessKey.value) {
    return []
  }

  try {
    const raw = localStorage.getItem(lastAccessKey.value)

    if (!raw) return []

    const parsed = JSON.parse(raw) as LastAccessEntry[]

    if (!Array.isArray(parsed)) return []

    return parsed
      .filter(entry =>
        myWorkspaces.value.some(
          w => String(w.id) === String(entry.id),
        ),
      )
      .slice(0, 3)
      .map(entry => ({
        ...entry,
        date: entry.at
          ? formatAccessDate(entry.at)
          : entry.date,
      }))
  } catch {
    return []
  }
}

function rememberAccess(
  card: ReturnType<typeof styleForRole> & {
    id: string | number
    name: string
  },
) {
  if (import.meta.server || !lastAccessKey.value) return

  const next: LastAccessEntry[] = [
    {
      id: card.id,
      project: card.name,
      role: card.roleLabel,
      icon: card.icon,
      iconClass: card.iconColor,
      badgeClass: card.historyBadgeClass,
      date: 'Hoje',
      at: new Date().toISOString(),
    },
    ...readLastAccess().filter(
      item => String(item.id) !== String(card.id),
    ),
  ].slice(0, 3)

  try {
    localStorage.setItem(
      lastAccessKey.value,
      JSON.stringify(next),
    )

    lastAccess.value = next
  } catch {
    // Falhas no armazenamento não impedem o acesso.
  }
}

function styleForRole(roleRaw: string) {
  const role = (roleRaw || 'colaborador').toLowerCase()

  if (role === 'admin' || role === 'administrador') {
    return {
      role: 'admin',
      roleLabel: 'Admin',
      displayName: 'Painel Administrativo',
      roleDesc: 'Acesso total ao sistema',
      icon: 'i-lucide-folder',
      iconBg: 'bg-rose-200',
      iconColor: 'text-[#ef4444]',
      badgeIcon: 'i-lucide-crown',
      badgeClass: 'text-[#f43f5e]',
      borderClass: 'border-[#fecaca]',
      roleDescClass: 'text-[#ef4444]',
      btnClass: 'bg-[#dc2626] hover:bg-[#b91c1c] text-white border-transparent shadow-sm',
      desc: null as string | null,
      perms: [
        { label: 'Gerenciar usuários e permissões', icon: 'i-lucide-users' },
        { label: 'Configurar projetos e fluxos', icon: 'i-lucide-settings' },
        { label: 'Relatórios e métricas globais', icon: 'i-lucide-bar-chart-2' },
      ],
      historyBadgeClass: 'bg-rose-50 text-rose-500',
    }
  }

  if (role === 'gestor') {
    return {
      role: 'gestor',
      roleLabel: 'Gestor',
      displayName: null as string | null,
      roleDesc: 'Gestor',
      icon: 'i-lucide-monitor',
      iconBg: 'bg-[#f3e8ff]',
      iconColor: 'text-[#d946ef]',
      badgeIcon: 'i-lucide-user',
      badgeClass: 'text-[#d946ef]',
      borderClass: 'border-[#f3e8ff]',
      roleDescClass: 'text-[#d946ef]',
      btnClass: 'bg-white hover:bg-[#faf5ff] text-[#c026d3] border-[#e879f9]',
      desc: 'Gerencia tarefas, prazos e equipe deste projeto.',
      perms: null as { label: string; icon: string }[] | null,
      historyBadgeClass: 'bg-fuchsia-50 text-fuchsia-500',
    }
  }

  if (role === 'visualizador') {
    return {
      role: 'colaborador',
      roleLabel: 'Visualizador',
      displayName: null,
      roleDesc: 'Acesso total ao sistema',
      icon: 'i-lucide-megaphone',
      iconBg: 'bg-[#e0f2fe]',
      iconColor: 'text-[#38bdf8]',
      badgeIcon: 'i-lucide-eye',
      badgeClass: 'text-[#38bdf8]',
      borderClass: 'border-[#e0f2fe]',
      roleDescClass: 'text-[#38bdf8]',
      btnClass: 'bg-white hover:bg-[#f0f9ff] text-[#0284c7] border-[#7dd3fc]',
      desc: 'Visualize o andamento das tarefas e acompanhe o progresso.',
      perms: null,
      historyBadgeClass: 'bg-sky-50 text-sky-500',
    }
  }

  return {
    role: 'colaborador',
    roleLabel: 'Colaborador',
    displayName: null,
    roleDesc: 'Colaborador',
    icon: 'i-lucide-smartphone',
    iconBg: 'bg-[#fff7ed]',
    iconColor: 'text-[#fb923c]',
    badgeIcon: 'i-lucide-user',
    badgeClass: 'text-[#fb923c]',
    borderClass: 'border-[#ffedd5]',
    roleDescClass: 'text-[#f59e0b]',
    btnClass: 'bg-white hover:bg-[#fffbeb] text-[#d97706] border-[#fdba74]',
    desc: 'Acompanhe e execute suas tarefas neste projeto.',
    perms: null,
    historyBadgeClass: 'bg-amber-50 text-amber-500',
  }
}

const projects = computed(() => {
  return myWorkspaces.value.map((w) => {
    const style = styleForRole(w.role)
    return {
      id: w.id,
      name: w.nome,
      workspaceName: w.nome,
      ...style,
    }
  })
})

const fallbackLastAccess = computed(() => lastAccess.value)

async function enterWorkspace(
  workspaceId: string | number,
  role: string,
) {
  const card = projects.value.find(
    p => String(p.id) === String(workspaceId),
  )

  if (!card) return

  if (!selectWorkspace(workspaceId)) return

  clearTasksState()
  clearProjectsState()
  clearTeamsState()

  rememberAccess({
    ...card,
    name: card.workspaceName,
  })

  const targetRoute = auth.resolveRoleRoute(card.role)

  await navigateTo(targetRoute)
}

const showEditWorkspace = ref(false)
const showDeleteWorkspace = ref(false)

const selectedWorkspace = ref<{
  id: string | number
  nome: string
} | null>(null)

const editedName = ref('')
const deleteConfirmation = ref('')

function openEditWorkspace(id: string | number, nome: string) {
  if (isUpdating.value || isCreating.value) return

  workspaceError.value = null
  selectedWorkspace.value = { id, nome }
  editedName.value = nome
  showEditWorkspace.value = true
}

function openDeleteWorkspace(id: string | number, nome: string) {
  if (isUpdating.value || isCreating.value) return

  workspaceError.value = null
  selectedWorkspace.value = { id, nome }
  deleteConfirmation.value = ''
  showDeleteWorkspace.value = true
}

function workspaceActions(id: string | number, nome: string) {
  return [[
    {
      label: 'Editar workspace',
      icon: 'i-lucide-pencil',
      onSelect: () => openEditWorkspace(id, nome),
    },
    {
      label: 'Excluir workspace',
      icon: 'i-lucide-trash-2',
      onSelect: () => openDeleteWorkspace(id, nome),
    },
  ]]
}

function refreshAccessHistory() {
  const entries = readLastAccess().map(entry => ({
    ...entry,
    project: myWorkspaces.value.find(
      w => String(w.id) === String(entry.id),
    )?.nome ?? entry.project,
  }))

  lastAccess.value = entries

  if (import.meta.client && lastAccessKey.value) {
    try {
      localStorage.setItem(
        lastAccessKey.value,
        JSON.stringify(entries),
      )
    } catch {
      // Falhas no armazenamento não impedem o acesso.
    }
  }
}

async function handleEditWorkspace() {
  if (!selectedWorkspace.value || isUpdating.value) return

  const version = auth.sessionVersion.value

  const workspace = await updateWorkspace(
    selectedWorkspace.value.id,
    editedName.value,
  )

  if (version !== auth.sessionVersion.value || !workspace) return

  showEditWorkspace.value = false
  selectedWorkspace.value = null
  refreshAccessHistory()
}

async function handleDeleteWorkspace() {
  if (
    !selectedWorkspace.value
    || deleteConfirmation.value !== 'EXCLUIR'
    || isUpdating.value
  ) return

  const version = auth.sessionVersion.value

  const deleted = await deleteWorkspace(
    selectedWorkspace.value.id,
    deleteConfirmation.value,
  )

  if (version !== auth.sessionVersion.value || !deleted) return

  clearTasksState()
  clearProjectsState()
  clearTeamsState()

  showDeleteWorkspace.value = false
  selectedWorkspace.value = null
  deleteConfirmation.value = ''

  refreshAccessHistory()
}

const showCreateWorkspace = ref(false)

const newWorkspace = ref({
  nome: '',
})

async function handleCreateWorkspace() {
  const version = auth.sessionVersion.value

  const workspace = await createWorkspace(
    newWorkspace.value.nome,
  )

  if (version !== auth.sessionVersion.value) return
  if (!workspace) return

  newWorkspace.value.nome = ''
  showCreateWorkspace.value = false
  lastAccess.value = readLastAccess()
}

function openCreateWorkspace() {
  workspaceError.value = null
  newWorkspace.value.nome = ''
  showCreateWorkspace.value = true
}

async function reloadWorkspaces() {
  isLoading.value = true

  try {
    await fetchWorkspaces()
    lastAccess.value = readLastAccess()
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div
    class="relative min-h-screen overflow-hidden bg-white font-sans dark:bg-slate-950"
  >
    <!-- blobs do mock -->
    <div
      class="pointer-events-none absolute -left-16 top-36 size-52 rounded-full bg-[#f5d0fe] opacity-80 dark:opacity-25"
    />
    <div
      class="pointer-events-none absolute -right-10 -top-8 size-56 rounded-full bg-[#fed7aa] opacity-80 dark:opacity-25"
    />
    <div
      class="pointer-events-none absolute right-0 top-0 h-40 w-72 rounded-bl-[140px] bg-[#ffedd5] opacity-70 dark:opacity-20"
    />

    <div
      class="relative z-10 mx-auto flex min-h-screen max-w-[1120px] flex-col px-6 pb-10 pt-3"
    >
      <header class="grid grid-cols-[1fr_auto_1fr] items-center py-2">
        <div class="flex items-center gap-1">
          <UButton
            variant="ghost"
            color="neutral"
            icon="i-lucide-moon"
            square
            size="sm"
            aria-label="Alternar tema"
            class="text-slate-700 dark:text-slate-200"
            @click="toggleTheme"
          />
          <UButton
            variant="ghost"
            color="neutral"
            icon="i-lucide-log-out"
            square
            size="sm"
            aria-label="Sair"
            class="text-slate-700 dark:text-slate-200"
            @click="handleLogout"
          />
        </div>
        <img
          src="/civitas-logo-transparent.png"
          alt="Civitas"
          class="h-9 w-auto justify-self-center object-contain"
        />
        <div class="flex justify-end">
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-mail"
            size="sm"
            :label="receivedInvites.length
              ? `Convites (${receivedInvites.length})`
              : 'Convites'"
            :loading="invitesLoading"
            :disabled="processingInvite !== null || isLoading"
            @click="loadReceivedInvites"
          />
        </div>
      </header>

      <section class="mx-auto max-w-2xl pb-7 pt-5 text-center">
        <h1
          class="text-[28px] font-extrabold tracking-tight text-slate-800 dark:text-white sm:text-[32px]"
        >
          Bem vindo(a), {{ currentUser.name }}!
        </h1>
        <p
          class="mx-auto mt-2 max-w-xl text-[15px] leading-relaxed text-slate-400"
        >
          Você tem acesso a diferentes trabalhos. Escolha o projeto e o seu
          papel para continuar.
        </p>
      </section>

      <section
        v-if="receivedInvites.length || invitesError || invitesLoading"
        class="mb-4 rounded-[20px] border border-violet-200 bg-white p-5 dark:border-violet-900 dark:bg-slate-900 sm:p-6"
      >
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <UIcon
              name="i-lucide-mail"
              class="size-5 text-violet-500"
            />

            <h2 class="text-[15px] font-bold text-slate-800 dark:text-slate-100">
              Convites recebidos
            </h2>

            <UBadge color="neutral" variant="soft">
              {{ receivedInvites.length }}
            </UBadge>
          </div>

          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-refresh-cw"
            label="Atualizar"
            size="sm"
            :loading="invitesLoading"
            :disabled="processingInvite !== null"
            @click="loadReceivedInvites"
          />
        </div>

        <p
          v-if="invitesError"
          role="alert"
          class="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400"
        >
          {{ invitesError }}
        </p>

        <p
          v-if="invitesLoading"
          class="text-sm text-slate-400"
        >
          Carregando convites...
        </p>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <article
            v-for="invite in receivedInvites"
            :key="invite.id"
            class="rounded-2xl border border-violet-100 p-4 dark:border-violet-900"
          >
            <div class="flex items-start gap-3">
              <div class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                <UIcon name="i-lucide-building-2" class="size-6" />
              </div>

              <div class="min-w-0">
                <h3 class="break-words font-bold text-slate-800 dark:text-slate-100">
                  {{ invite.workspace?.nome || 'Workspace' }}
                </h3>

                <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Você recebeu um convite para participar.
                </p>

                <p
                  class="mt-2 text-sm font-semibold"
                  :class="styleForRole(invite.role).roleDescClass"
                >
                  Perfil: {{ styleForRole(invite.role).roleLabel }}
                </p>

                <p class="mt-1 text-xs text-slate-400">
                  Válido até {{ formatInviteDate(invite.expires_at) }}
                </p>
              </div>
            </div>

            <div class="mt-4 flex flex-wrap justify-end gap-2">
              <UButton
                color="neutral"
                variant="outline"
                label="Recusar"
                :disabled="processingInvite !== null || invitesLoading || isCreating || isUpdating || isLoading"
                @click="() => respondToInvite(invite, false)"
              />

              <UButton
                color="primary"
                icon="i-lucide-check"
                label="Aceitar convite"
                class="bg-violet-600 text-white hover:bg-violet-700"
                :loading="processingInvite === invite.id"
                :disabled="processingInvite !== null || invitesLoading || isCreating || isUpdating || isLoading"
                @click="() => respondToInvite(invite, true)"
              />
            </div>
          </article>
        </div>
      </section>

      <section
        class="rounded-[20px] border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      >
        <div class="mb-5 flex items-center gap-2">
          <UIcon
            name="i-heroicons-rectangle-group"
            class="size-[18px] text-[#ef4444]"
          />
          <span class="text-[15px] font-bold text-slate-800 dark:text-slate-100"
            >Escolha onde você quer atuar</span
          >
        </div>

        <div
          v-if="isLoading"
          class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div
            v-for="n in 4"
            :key="n"
            class="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        </div>

        <div
          v-if="!isLoading && workspaceError && !showCreateWorkspace && !showEditWorkspace && !showDeleteWorkspace"
          role="alert"
          class="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-600 dark:bg-red-950/30"
        >
          <p>{{ workspaceError }}</p>
          <UButton
            class="mt-2"
            color="error"
            variant="soft"
            label="Atualizar lista"
            @click="reloadWorkspaces"
          />
        </div>

        <p
          v-if="!isLoading && !projects.length && !workspaceError"
          class="rounded-xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400"
        >
          Você ainda não pertence a nenhum workspace.
        </p>

        <div
          v-if="!isLoading"
          class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <article
            v-for="project in projects"
            :key="String(project.id)"
            class="relative flex min-h-73 flex-col rounded-2xl border bg-white p-5 dark:bg-slate-900"
            :class="project.borderClass"
          >
            <div
              class="absolute right-4 top-4 flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.04em]"
              :class="project.badgeClass"
            >
              <UIcon :name="project.badgeIcon" class="size-3.5" />
              <span>{{ project.roleLabel }}</span>

              <UDropdownMenu
                v-if="project.role === 'admin'"
                :items="workspaceActions(project.id, project.name)"
              >
                <UButton
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-ellipsis-vertical"
                  size="xs"
                  square
                  aria-label="Gerenciar workspace"
                  :disabled="isUpdating || isCreating || processingInvite !== null"
                />
              </UDropdownMenu>
            </div>

            <div
              class="mb-4 flex size-14 items-center justify-center rounded-2xl"
              :class="project.iconBg"
            >
              <UIcon
                :name="project.icon"
                class="size-7"
                :class="project.iconColor"
              />
            </div>

            <h3
              class="pr-16 text-[16px] font-bold leading-snug text-slate-800 dark:text-slate-100"
            >
              {{ project.name }}
            </h3>
            <p
              class="mt-1 text-[13px] font-semibold"
              :class="project.roleDescClass"
            >
              {{ project.roleDesc }}
            </p>

            <p
              v-if="project.desc"
              class="mt-2 text-[13px] leading-relaxed text-slate-400"
            >
              {{ project.desc }}
            </p>

            <ul v-if="project.perms" class="mt-3 flex flex-col gap-2.5">
              <li
                v-for="perm in project.perms"
                :key="perm.label"
                class="flex items-start gap-2 text-[13px] leading-snug text-slate-500"
              >
                <UIcon
                  :name="perm.icon"
                  class="mt-0.5 size-4 shrink-0"
                  :class="project.iconColor"
                />
                {{ perm.label }}
              </li>
            </ul>

            <div class="flex-1" />

            <button
              type="button"
              class="mt-5 flex w-full items-center justify-center gap-1 rounded-xl border py-2.5 text-[14px] font-semibold transition-colors"
              :class="project.btnClass"
              :disabled="isUpdating || isCreating || processingInvite !== null"
              @click="enterWorkspace(project.id, project.role)"
            >
              Entrar como {{ project.roleLabel }}
              <span class="text-base leading-none">→</span>
            </button>
          </article>
          <!-- Criação disponível para usuários autenticados -->
          <button

            type="button"
            class="flex min-h-73 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-5 text-center transition-all hover:border-rose-400 hover:bg-rose-50/50 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-rose-500 dark:hover:bg-rose-950/20"
            :disabled="isUpdating || isCreating || processingInvite !== null"
            @click="openCreateWorkspace"
          >
            <div
              class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400"
            >
              <UIcon name="i-heroicons-plus" class="size-7" />
            </div>

            <h3 class="text-base font-bold text-slate-800 dark:text-slate-100">
              Criar workspace
            </h3>

            <p
              class="mt-2 max-w-[190px] text-sm leading-relaxed text-slate-400"
            >
              Adicione um novo espaço de trabalho ao Civitas.
            </p>

            <span
              class="mt-5 flex items-center gap-1 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-600"
            >
              <UIcon name="i-lucide-plus" class="size-4" />
              Novo workspace
            </span>
          </button>
          <UModal
            v-model:open="showEditWorkspace"
            :dismissible="!isUpdating"
          >
            <template #content>
              <div class="p-6 space-y-5">
                <div>
                  <h2 class="text-xl font-bold text-slate-800 dark:text-white">
                    Editar workspace
                  </h2>
                  <p class="mt-1 text-sm text-slate-400">
                    Altere o nome do espaço de trabalho.
                  </p>
                </div>

                <UFormField label="Nome do workspace" required>
                  <UInput
                    v-model="editedName"
                    :maxlength="100"
                    :disabled="isUpdating"
                    class="w-full"
                    @keydown.enter.prevent="handleEditWorkspace"
                  />
                </UFormField>

                <p class="text-right text-xs text-slate-400">
                  {{ editedName.length }}/100 caracteres
                </p>

                <p
                  v-if="workspaceError"
                  role="alert"
                  class="text-sm text-red-500"
                >
                  {{ workspaceError }}
                </p>

                <div class="flex justify-end gap-2">
                  <UButton
                    color="neutral"
                    variant="ghost"
                    label="Cancelar"
                    :disabled="isUpdating"
                    @click="() => { showEditWorkspace = false }"
                  />

                  <UButton
                    color="error"
                    icon="i-lucide-check"
                    label="Salvar alterações"
                    :loading="isUpdating"
                    :disabled="isUpdating || editedName.trim().length < 3 || editedName.trim().length > 100"
                    @click="handleEditWorkspace"
                  />
                </div>
              </div>
            </template>
          </UModal>

          <UModal
            v-model:open="showDeleteWorkspace"
            :dismissible="!isUpdating"
            title="Excluir workspace"
            description="Confirme a exclusão permanente do workspace."
          >
            <template #content>
              <div class="flex max-h-[85dvh] min-h-0 flex-col"><div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                <div class="flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
                  <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400">
                    <UIcon
                      name="i-lucide-trash-2"
                      class="size-5"
                    />
                  </div>

                  <h2 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Excluir workspace
                  </h2>
                </div>

                <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  Você tem certeza de que deseja excluir o workspace abaixo?
                </p>

                <div class="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                  <UIcon
                    name="i-lucide-folder"
                    class="size-5 shrink-0 text-violet-600 dark:text-violet-400"
                  />

                  <span class="min-w-0 break-words font-semibold text-slate-900 dark:text-slate-100">
                    {{ selectedWorkspace?.nome }}
                  </span>
                </div>

                <div class="space-y-3 rounded-xl border border-red-300 bg-red-50/50 p-4 dark:border-red-800 dark:bg-red-950/20">
                  <div class="flex items-center gap-2 text-red-700 dark:text-red-400">
                    <UIcon
                      name="i-lucide-triangle-alert"
                      class="size-5 shrink-0"
                    />
                    <h3 class="font-semibold">Atenção!</h3>
                  </div>

                  <div class="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    <p>Ao excluir este workspace, você perderá permanentemente:</p>

                    <ul class="list-disc space-y-1 pl-5">
                      <li>Todos os projetos e equipes.</li>
                      <li>Todas as tarefas e subtarefas.</li>
                      <li>Registros de anexos e históricos.</li>
                      <li>Convites e pontos deste workspace.</li>
                    </ul>

                    <p class="font-semibold text-red-700 dark:text-red-400">
                      Não será possível recuperar essas informações.
                    </p>
                  </div>
                </div>

                <p class="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  As contas dos usuários e os demais workspaces serão preservados.
                </p>

                <UFormField
                  label="Para confirmar a exclusão, digite EXCLUIR no campo abaixo."
                  required
                >
                  <UInput
                    v-model="deleteConfirmation"
                    placeholder="Digite EXCLUIR"
                    :disabled="isUpdating"
                    autocomplete="off"
                    spellcheck="false"
                    size="lg"
                    class="mt-1 w-full"
                  />
                </UFormField>

                <p
                  v-if="workspaceError"
                  role="alert"
                  class="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-400"
                >
                  {{ workspaceError }}
                </p>

                </div><div class="grid shrink-0 grid-cols-2 gap-3 border-t border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                  <UButton
                    color="neutral"
                    variant="outline"
                    label="Cancelar"
                    size="lg"
                    block
                    :disabled="isUpdating"
                    @click="() => { showDeleteWorkspace = false }"
                  />

                  <UButton
                    color="error"
                    variant="solid"
                    label="Excluir workspace"
                    size="lg"
                    block
                    :loading="isUpdating"
                    :disabled="isUpdating || deleteConfirmation !== 'EXCLUIR'"
                    @click="handleDeleteWorkspace"
                  />
                </div>
              </div>
            </template>
          </UModal>

          <UModal v-model:open="showCreateWorkspace" :dismissible="!isCreating">
            <template #content>
              <div class="p-6 space-y-5">
                <div>
                  <h2 class="text-xl font-bold text-slate-800 dark:text-white">
                    Criar workspace
                  </h2>
                  <p class="mt-1 text-sm text-slate-400">
                    Preencha os dados do novo espaço de trabalho.
                  </p>
                </div>

                <div class="space-y-4">
                  <UFormField label="Nome do workspace" required>
                    <UInput
                      v-model="newWorkspace.nome"
                      :maxlength="100"
                      :disabled="isCreating"
                      @keydown.enter.prevent="handleCreateWorkspace"
                      placeholder="Ex: Plataforma E-commerce"
                      class="w-full"
                    />
                  </UFormField>


                </div>

                <p
                  v-if="workspaceError"
                  role="alert"
                  class="text-sm text-red-500"
                >
                  {{ workspaceError }}
                </p>

                <div class="flex justify-end gap-2">
                  <UButton
                    color="neutral"
                    variant="ghost"
                    label="Cancelar"
                    :disabled="isCreating"
                    @click="() => {showCreateWorkspace = false}"
                  />

                  <UButton
                    color="error"
                    icon="i-lucide-plus"
                    label="Criar workspace"
                    :loading="isCreating"
                    :disabled="isCreating || newWorkspace.nome.trim().length < 3"
                    @click="handleCreateWorkspace"

                  />
                </div>
              </div>
            </template>
          </UModal>
        </div>
      </section>

      <section class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1.15fr_0.85fr]">
        <div
          class="rounded-[20px] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <div class="mb-4 flex items-center gap-2">
            <UIcon name="i-heroicons-clock" class="size-[18px] text-rose-500" />
            <span
              class="text-[15px] font-bold text-slate-800 dark:text-slate-100"
              >Últimos acessos</span
            >
          </div>
          <div class="flex flex-col gap-3.5">
            <div
              v-for="entry in fallbackLastAccess"
              :key="`${entry.project}-${entry.role}`"
              class="grid grid-cols-[1fr_auto_auto] items-center gap-3"
            >
              <div
                class="flex min-w-0 items-center gap-2.5 text-[14px] text-slate-600 dark:text-slate-200"
              >
                <UIcon
                  :name="entry.icon"
                  class="size-4 shrink-0"
                  :class="entry.iconClass"
                />
                <span class="truncate">{{ entry.project }}</span>
              </div>
              <span
                class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold bg-slate-200 dark:bg-slate-800 uppercase tracking-wide"
                :class="entry.badgeClass"
              >
                {{ entry.role }}
              </span>
              <span class="whitespace-nowrap text-[13px] text-slate-400">{{
                entry.date
              }}</span>
            </div>
            <p v-if="!fallbackLastAccess.length" class="text-sm text-slate-400">
              Nenhum acesso recente.
            </p>
          </div>
        </div>

        <div
          class="rounded-[20px] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <div class="mb-3 flex items-center gap-2">
            <UIcon name="i-lucide-map-pin" class="size-[18px] text-[#a855f7]" />
            <span
              class="text-[15px] font-bold text-slate-800 dark:text-slate-100"
              >Dica</span
            >
          </div>
          <p class="text-[14px] leading-relaxed text-slate-400">
            Você pode alternar entre seus acessos a qualquer momento. Basta
            voltar a esta tela e escolher outra opção.
          </p>
        </div>
      </section>

      <footer class="mt-5 flex justify-center">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#ef4444] hover:text-[#dc2626]"
          @click="handleLogout"
        >
          <UIcon name="i-lucide-log-out" class="size-4" />
          Sair da conta
        </button>
      </footer>
    </div>
  </div>
</template>