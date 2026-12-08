<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { WorkspaceRole } from '~/composables/useWorkspace'
import {
  getInviteStatus,
  useWorkspaceInvites
} from '~/composables/useWorkspaceInvites'
import type {
  WorkspaceMember,
  WorkspaceInvite,
  InviteStatus
} from '~/composables/useWorkspaceInvites'

definePageMeta({ sidebarWidget: 'project' })

const toast = useToast()
const auth = useAuth()
const { activeWorkspaceId, activeRole } = useWorkspace()

const {
  fetchMembers,
  fetchInvites,
  sendInvite,
  revokeInvite,
  removeMember
} = useWorkspaceInvites()

const members = ref<WorkspaceMember[]>([])
const invites = ref<WorkspaceInvite[]>([])
const loading = ref(false)
const saving = ref(false)
const loadError = ref('')
const formError = ref('')
const search = ref('')
const roleFilter = ref<WorkspaceRole | 'all'>('all')
const inviteOpen = ref(false)
const cancelOpen = ref(false)
const removeOpen = ref(false)
const selectedMember = ref<WorkspaceMember | null>(null)
const removeError = ref('')
const selectedInvite = ref<WorkspaceInvite | null>(null)
const email = ref('')
const role = ref<WorkspaceRole>('colaborador')

const roleLabels: Record<WorkspaceRole, string> = {
  admin: 'Administrador',
  gestor: 'Gestor',
  colaborador: 'Colaborador'
}

const roleClasses: Record<WorkspaceRole, string> = {
  admin: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  gestor: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  colaborador: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300'
}

function getRoleClass(value: string): string {
  if (value === 'admin' || value === 'gestor' || value === 'colaborador') {
    return roleClasses[value]
  }

  return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
}

const statusLabels: Record<InviteStatus, string> = {
  pending: 'Pendente',
  accepted: 'Aceito',
  declined: 'Recusado',
  revoked: 'Cancelado',
  expired: 'Expirado'
}

const statusColors = {
  pending: 'warning',
  accepted: 'success',
  declined: 'error',
  revoked: 'neutral',
  expired: 'neutral'
} as const

const roleItems = [
  { label: 'Administrador', value: 'admin' },
  { label: 'Gestor', value: 'gestor' },
  { label: 'Colaborador', value: 'colaborador' }
]

const filters: {
  label: string
  value: WorkspaceRole | 'all'
}[] = [
  { label: 'Todos', value: 'all' },
  { label: 'Administradores', value: 'admin' },
  { label: 'Gestores', value: 'gestor' },
  { label: 'Colaboradores', value: 'colaborador' }
]

const filteredMembers = computed(() => {
  const term = search.value.trim().toLowerCase()

  return members.value.filter(member => {
    const matchesRole =
      roleFilter.value === 'all' ||
      member.role === roleFilter.value

    const matchesSearch = [
      member.nome,
      member.sobrenome,
      member.email
    ].filter(Boolean).join(' ').toLowerCase().includes(term)

    return matchesRole && matchesSearch
  })
})

const pendingCount = computed(() =>
  invites.value.filter(
    invite => getInviteStatus(invite) === 'pending'
  ).length
)

const memberColumns: TableColumn<WorkspaceMember>[] = [
  { accessorKey: 'id', header: 'ID' },
  { accessorKey: 'nome', header: 'Nome' },
  { accessorKey: 'email', header: 'E-mail' },
  { accessorKey: 'role', header: 'Perfil de acesso' },
  { id: 'action', header: 'Ações' }
]

const inviteColumns: TableColumn<WorkspaceInvite>[] = [
  { accessorKey: 'email', header: 'E-mail' },
  { accessorKey: 'role', header: 'Perfil de acesso' },
  { id: 'status', header: 'Status' },
  { accessorKey: 'expires_at', header: 'Validade' },
  { id: 'action', header: 'Ações' }
]

let generation = 0

function contextValid(version: number) {
  return version === generation && activeRole.value === 'admin'
}

function errorMessage(error: unknown, fallback: string) {
  const err = error as {
    statusCode?: number
    response?: { status?: number }
    data?: { message?: string }
  }

  const status = err?.statusCode ?? err?.response?.status

  if (status === 401) return 'Sua sessão expirou.'
  if (status === 403) return 'Você não possui permissão.'
  if (status === 422) return 'Verifique os dados informados.'
  if (status === 409) {
    return err.data?.message || 'A operação não está disponível.'
  }

  return fallback
}

async function loadData() {
  const version = ++generation

  members.value = []
  invites.value = []
  loadError.value = ''

  if (activeRole.value !== 'admin' || !activeWorkspaceId.value) {
    loading.value = false
    return
  }

  loading.value = true

  try {
    const [memberList, inviteList] = await Promise.all([
      fetchMembers(),
      fetchInvites()
    ])

    if (!contextValid(version)) return

    members.value = memberList
    invites.value = inviteList
  } catch (error) {
    if (contextValid(version)) {
      loadError.value = errorMessage(
        error,
        'Não foi possível carregar os acessos.'
      )
    }
  } finally {
    if (contextValid(version)) loading.value = false
  }
}

function openInvite() {
  email.value = ''
  role.value = 'colaborador'
  formError.value = ''
  inviteOpen.value = true
}

async function submitInvite() {
  if (saving.value || activeRole.value !== 'admin') return

  formError.value = ''

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    formError.value = 'Informe um e-mail válido.'
    return
  }

  const version = generation
  saving.value = true

  try {
    const result = await sendInvite(email.value, role.value)

    if (!contextValid(version)) return

    inviteOpen.value = false

    toast.add({
      title: result.email_sent
        ? 'Convite enviado'
        : 'Convite criado',
      description: result.email_sent
        ? 'O convite foi enviado ao e-mail informado.'
        : 'O convite está disponível, mas o envio do e-mail falhou.',
      color: result.email_sent ? 'success' : 'warning'
    })

    await loadData()
  } catch (error) {
    if (contextValid(version)) {
      formError.value = errorMessage(
        error,
        'Não foi possível confirmar o envio. Atualize a lista.'
      )
    }
  } finally {
    saving.value = false
  }
}

function openCancel(invite: WorkspaceInvite) {
  if (getInviteStatus(invite) !== 'pending') return

  selectedInvite.value = invite
  cancelOpen.value = true
}

async function confirmCancel() {
  const invite = selectedInvite.value

  if (!invite || saving.value || activeRole.value !== 'admin') return

  const version = generation
  saving.value = true

  try {
    await revokeInvite(invite.id)

    if (!contextValid(version)) return

    cancelOpen.value = false
    selectedInvite.value = null

    toast.add({
      title: 'Convite cancelado',
      color: 'success'
    })

    await loadData()
  } catch (error) {
    if (contextValid(version)) {
      toast.add({
        title: errorMessage(error, 'Não foi possível cancelar o convite.'),
        color: 'error'
      })
    }
  } finally {
    saving.value = false
  }
}

function isCurrentMember(member: WorkspaceMember) {
  return String(member.id) === String(auth.user.value?.matricula)
}

function openRemove(member: WorkspaceMember) {
  if (!auth.user.value || isCurrentMember(member)) return

  if (saving.value || loading.value || activeRole.value !== 'admin') return

  selectedMember.value = member
  removeError.value = ''
  removeOpen.value = true
}

async function confirmRemove() {
  const member = selectedMember.value

  if (!member || saving.value || activeRole.value !== 'admin') return

  const version = generation
  saving.value = true
  removeError.value = ''

  try {
    await removeMember(member.id)

    if (!contextValid(version)) return

    removeOpen.value = false
    selectedMember.value = null

    toast.add({
      title: 'Acesso removido',
      description: 'O membro não possui mais acesso a este workspace.',
      color: 'success'
    })

    await loadData()
  } catch (error) {
    if (contextValid(version)) {
      const err = error as {
        data?: { message?: string }
      }

      removeError.value = err.data?.message || errorMessage(
        error,
        'Não foi possível remover o acesso.'
      )
    }
  } finally {
    saving.value = false
  }
}

function formatDate(value: string) {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('pt-BR')
}

watch(
  [activeWorkspaceId, activeRole, auth.sessionVersion],
  () => {
    inviteOpen.value = false
    cancelOpen.value = false
    selectedInvite.value = null
    removeOpen.value = false
    selectedMember.value = null
    removeError.value = ''
    formError.value = ''
    void loadData()
  },
  { immediate: true, flush: 'sync' }
)

onBeforeUnmount(() => {
  generation++
})
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-800 dark:text-slate-100">
          Acessos
        </h1>
        <p class="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Gerencie membros, permissões e convites do workspace.
        </p>
      </div>

      <div class="flex items-center gap-3">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-heroicons-arrow-path"
          label="Atualizar"
          :loading="loading"
          :disabled="saving"
          @click="loadData"
        />

        <UButton
          class="border border-transparent shadow-sm font-medium text-slate-700 bg-slate-50 dark:bg-slate-900 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-200 dark:hover:border-violet-800 dark:hover:bg-violet-950/30 dark:hover:text-violet-200"
          icon="i-heroicons-plus"
          label="Convidar"
          :disabled="loading || saving || activeRole !== 'admin'"
          @click="openInvite"
        />
      </div>
    </div>

    <UAlert
      v-if="loadError"
      color="error"
      variant="soft"
      :title="loadError"
    />

    <div class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
        <button
          v-for="filter in filters"
          :key="filter.value"
          type="button"
          class="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
          :class="roleFilter === filter.value
            ? getRoleClass(filter.value)
            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'"
          @click="roleFilter = filter.value"
        >
          {{ filter.label }}
        </button>
      </div>

      <UInput
        v-model="search"
        icon="i-heroicons-magnifying-glass"
        placeholder="Buscar usuários"
        class="w-full sm:w-56"
      />
    </div>

    <section class="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
      <div class="border-b border-slate-200 p-4 dark:border-slate-800">
        <h2 class="font-semibold">Membros do workspace</h2>
        <p class="text-xs text-slate-500">
          {{ members.length }} membros
        </p>
      </div>

      <UTable
        :data="filteredMembers"
        :columns="memberColumns"
        :loading="loading"
        class="w-full"
      >
        <template #nome-cell="{ row }">
          <div class="flex items-center gap-3">
            <UAvatar
              :src="row.original.avatar || undefined"
              :alt="[row.original.nome, row.original.sobrenome].filter(Boolean).join(' ')"
              size="md"
              class="shrink-0"
            />
            <span>
              {{ row.original.nome }} {{ row.original.sobrenome }}
            </span>
          </div>
        </template>

        <template #role-cell="{ row }">
          <span
            class="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold"
            :class="getRoleClass(row.original.role)"
          >
            {{ roleLabels[row.original.role] }}
          </span>
        </template>

        <template #action-cell="{ row }">
          <UButton
            v-if="auth.user.value && !isCurrentMember(row.original)"
            color="error"
            variant="ghost"
            size="sm"
            icon="i-heroicons-trash"
            label="Remover"
            :disabled="saving || loading"
            @click="openRemove(row.original)"
          />
        </template>

        <template #empty>
          {{ loadError ? 'Dados indisponíveis.' : 'Nenhum membro encontrado.' }}
        </template>
      </UTable>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
      <div class="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
        <div>
          <h2 class="font-semibold">Convites enviados</h2>
          <p class="text-xs text-slate-500">
            Acompanhe os convites deste workspace.
          </p>
        </div>

        <UBadge color="warning" variant="soft">
          {{ pendingCount }} pendentes
        </UBadge>
      </div>

      <UTable
        :data="invites"
        :columns="inviteColumns"
        :loading="loading"
        class="w-full"
      >
        <template #role-cell="{ row }">
          <span
            class="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold"
            :class="getRoleClass(row.original.role)"
          >
            {{ roleLabels[row.original.role] }}
          </span>
        </template>

        <template #status-cell="{ row }">
          <UBadge
            :color="statusColors[getInviteStatus(row.original)]"
            variant="soft"
          >
            {{ statusLabels[getInviteStatus(row.original)] }}
          </UBadge>
        </template>

        <template #expires_at-cell="{ row }">
          {{ formatDate(row.original.expires_at) }}
        </template>

        <template #action-cell="{ row }">
          <UButton
            v-if="getInviteStatus(row.original) === 'pending'"
            color="error"
            variant="ghost"
            size="sm"
            label="Cancelar"
            :disabled="saving || loading"
            @click="openCancel(row.original)"
          />
        </template>

        <template #empty>
          {{ loadError ? 'Dados indisponíveis.' : 'Nenhum convite enviado.' }}
        </template>
      </UTable>
    </section>

    <UModal
      v-model:open="inviteOpen"
      title="Convidar para o workspace"
      :dismissible="!saving"
    >
      <template #body>
        <form class="space-y-4" @submit.prevent="submitInvite">
          <UFormField label="E-mail" required>
            <UInput
              v-model="email"
              type="email"
              placeholder="exemplo@email.com"
              class="w-full"
              :disabled="saving"
              required
            />
          </UFormField>

          <UFormField label="Perfil de acesso" required>
            <USelect
              v-model="role"
              :items="roleItems"
              class="w-full"
              :disabled="saving"
            />
          </UFormField>

          <p class="text-xs text-slate-500">
            O convite será válido por 7 dias. A pessoa deverá entrar
            com o mesmo e-mail e confirmar sua conta.
          </p>

          <UAlert
            v-if="formError"
            color="error"
            variant="soft"
            :title="formError"
          />

          <div class="flex justify-end gap-2">
            <UButton
              type="button"
              color="neutral"
              variant="ghost"
              label="Voltar"
              :disabled="saving"
              @click="() => { inviteOpen = false }"
            />

            <UButton
              type="submit"
              label="Enviar convite"
              :loading="saving"
              :disabled="saving"
            />
          </div>
        </form>
      </template>
    </UModal>

    <UModal
      v-model:open="removeOpen"
      title="Remover acesso"
      :dismissible="!saving"
    >
      <template #body>
        <div class="space-y-4">
          <p class="text-sm">
            Deseja remover o acesso de
            <strong>
              {{ selectedMember?.nome }} {{ selectedMember?.sobrenome }}
            </strong>
            a este workspace?
          </p>

          <p class="text-sm text-slate-500 dark:text-slate-400">
            A pessoa perderá o acesso ao workspace.
            Sua conta, seus pontos e seu histórico serão preservados.
          </p>

          <UAlert
            v-if="removeError"
            color="error"
            variant="soft"
            :title="removeError"
          />

          <div class="flex justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              label="Voltar"
              :disabled="saving"
              @click="() => { removeOpen = false }"
            />

            <UButton
              color="error"
              label="Remover acesso"
              :loading="saving"
              :disabled="saving"
              @click="confirmRemove"
            />
          </div>
        </div>
      </template>
    </UModal>

    <UModal
      v-model:open="cancelOpen"
      title="Cancelar convite"
      :dismissible="!saving"
    >
      <template #body>
        <div class="space-y-4">
          <p class="text-sm">
            Deseja cancelar o convite enviado para
            <strong>{{ selectedInvite?.email }}</strong>?
          </p>

          <p class="text-sm text-slate-500">
            A pessoa não poderá mais aceitar este convite.
          </p>

          <div class="flex justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              label="Voltar"
              :disabled="saving"
              @click="() => { cancelOpen = false }"
            />

            <UButton
              color="error"
              label="Cancelar convite"
              :loading="saving"
              :disabled="saving"
              @click="confirmCancel"
            />
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
