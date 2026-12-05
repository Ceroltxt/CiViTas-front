<script setup lang="ts">
import type { PriorityKey, Task, Subtask } from '~/types'
import { fetchTasksFromSupabase } from '~/composables/useTasksData'
import { ENDPOINTS } from '~/services/endpoints'

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{ created: [] }>()

const auth = useAuth()
const nuxtApp = useNuxtApp()
const workspace = useWorkspace()
const config = useRuntimeConfig()
const authToken = useCookie<string | null>('auth_token')

const isGestorOrAdmin = computed(() => {
  const role = workspace.activeRole.value || ''
  return role === 'gestor' || role === 'admin'
})

interface AssigneeOption {
  id: string
  name: string
  role: string
}

interface ProjectOption {
  id: string
  name: string
}

/* ── Form state ── */
const title = ref('')
const description = ref('')
const priority = ref<PriorityKey | ''>('')
const deadline = ref('')
const selectedAssignee = ref<string>('')
const selectedProject = ref<string>('')
const availableAssignees = ref<AssigneeOption[]>([])
const availableProjects = ref<ProjectOption[]>([])
const selectedTeam = ref<string>('')
const availableTeams = ref<ProjectOption[]>([])
const subtaskInput = ref('')
const subtasks = ref<string[]>([])
const notifyUpdates = ref(true)
const isSubmitting = ref(false)
const errorMessage = ref<string | null>(null)

/* ── Validation ── */
const submitted = ref(false)

const errors = computed(() => ({
  title: submitted.value && !title.value.trim(),
  priority: submitted.value && !priority.value,
  deadline: submitted.value && !deadline.value,
  deadlinePast: submitted.value && !!deadline.value && deadline.value < todayISO.value,
}))

const todayISO = computed(() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})

const priorityPills: { value: PriorityKey; label: string; dot: string }[] = [
  { value: 'alta', label: 'Alta', dot: 'bg-rose-500' },
  { value: 'media', label: 'Média', dot: 'bg-amber-400' },
  { value: 'baixa', label: 'Baixa', dot: 'bg-emerald-500' },
]

function getHeaders() {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  if (workspace.activeWorkspaceId.value) {
    headers['X-Workspace-Id'] = workspace.activeWorkspaceId.value
  }
  if (authToken.value) {
    headers.Authorization = `Bearer ${authToken.value}`
  }
  return headers
}

let optionsRequestVersion = 0
const isLoadingOptions = ref(false)

async function loadSupabaseData() {
  const requestVersion = ++optionsRequestVersion
  const workspaceId = workspace.activeWorkspaceId.value
  const sessionVersion = auth.sessionVersion.value

  availableAssignees.value = []
  availableProjects.value = []
  availableTeams.value = []

  selectedAssignee.value = ''
  selectedProject.value = ''
  selectedTeam.value = ''

  errorMessage.value = null

  if (!workspaceId || !authToken.value) {
    errorMessage.value = 'Workspace ou sessão não identificados.'
    return
  }

  isLoadingOptions.value = true

  try {
    const baseURL = (config.public.apiBase as string) || 'http://localhost:8080/api'
    const headers = getHeaders()

    const [teamsData, projectsData] = await Promise.all([
      $fetch<any>(ENDPOINTS.teams, { baseURL, headers, retry: 0 }),
      $fetch<any>('/dashboard/projects', { baseURL, headers, retry: 0 }),
    ])

    if (
      requestVersion !== optionsRequestVersion ||
      workspaceId !== workspace.activeWorkspaceId.value ||
      sessionVersion !== auth.sessionVersion.value
    ) return

    const teams = Array.isArray(teamsData) ? teamsData : teamsData?.data
    const projects = Array.isArray(projectsData) ? projectsData : projectsData?.data

    if (!Array.isArray(teams) || !Array.isArray(projects)) {
      throw new Error('Resposta inválida da API.')
    }

    const membersMap = new Map<string, AssigneeOption>()

    for (const team of teams) {
      for (const member of Array.isArray(team.members) ? team.members : []) {
        membersMap.set(String(member.id), {
          id: String(member.id),
          name: `${member.name} (${member.role || 'Colaborador'})`,
          role: member.role || 'Colaborador',
        })
      }
    }

    availableAssignees.value = [...membersMap.values()]

    availableProjects.value = projects.map(p => ({
      id: String(p.id),
      name: p.name || p.nome,
    }))

    availableTeams.value = teams.map(t => ({
      id: String(t.id),
      name: t.name || t.nome,
    }))

  } catch (error) {
    if (requestVersion === optionsRequestVersion) {
      errorMessage.value = 'Não foi possível carregar os dados do workspace.'
    }

    console.error('Erro ao carregar opções:', error)
  } finally {
    if (requestVersion === optionsRequestVersion) {
      isLoadingOptions.value = false
    }
  }
}

watch(open, (isOpen) => {
  if (isOpen && isGestorOrAdmin.value) {
    loadSupabaseData()
  }
}, { immediate: true })

function addSubtask() {
  const v = subtaskInput.value.trim()
  if (v && !subtasks.value.includes(v)) {
    subtasks.value.unshift(v)
  }
  subtaskInput.value = ''
}

function onSubtaskKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    addSubtask()
  }
}

function removeSubtask(index: number) {
  subtasks.value.splice(index, 1)
}

const draggedIndex = ref<number | null>(null)

function onDragStart(index: number, event: DragEvent) {
  draggedIndex.value = index
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
  }
}

function onDragEnter(index: number) {
  if (draggedIndex.value === null || draggedIndex.value === index) return
  const items = [...subtasks.value]
  const draggedItem = items[draggedIndex.value]
  if (draggedItem === undefined) return
  items.splice(draggedIndex.value, 1)
  items.splice(index, 0, draggedItem)
  subtasks.value = items
  draggedIndex.value = index
}

function onDragEnd() {
  draggedIndex.value = null
}

function resetForm() {
  title.value = ''
  description.value = ''
  priority.value = ''
  deadline.value = ''
  subtaskInput.value = ''
  subtasks.value = []
  notifyUpdates.value = true
  submitted.value = false
  isSubmitting.value = false
  errorMessage.value = null
}

function closeModal() {
  optionsRequestVersion++
  isLoadingOptions.value = false
  open.value = false
  resetForm()
}

function formatDate(dateStr: string): string {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  return `${d} ${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][Number(m) - 1]}`
}

async function createTask() {
  if (isSubmitting.value || isLoadingOptions.value) return

  const workspaceId = workspace.activeWorkspaceId.value
  const sessionVersion = auth.sessionVersion.value

  if (!workspaceId || !authToken.value) {
    errorMessage.value = 'Workspace ou sessão não identificados.'
    return
  }

  if (
    isGestorOrAdmin.value &&
    !selectedProject.value &&
    !selectedTeam.value
  ) {
    errorMessage.value = 'Selecione um projeto ou uma equipe.'
    return
  }
  isSubmitting.value = true
  submitted.value = true
  errorMessage.value = null

  // Validação dos campos obrigatórios
  if (!title.value.trim()) {
    errorMessage.value = 'O título da tarefa é obrigatório.'
    isSubmitting.value = false
    return
  }
  if (!priority.value) {
    errorMessage.value = 'Selecione a prioridade da tarefa.'
    isSubmitting.value = false
    return
  }
  if (!deadline.value) {
    errorMessage.value = 'Selecione o prazo final da tarefa.'
    isSubmitting.value = false
    return
  }
  if (deadline.value < todayISO.value) {
    errorMessage.value = 'O prazo final deve ser hoje ou uma data futura.'
    isSubmitting.value = false
    return
  }

  try {
    const baseURL = (config.public.apiBase as string) || 'http://localhost:8080/api'
    const headers = getHeaders()
    const assigneeList = selectedAssignee.value ? [Number(selectedAssignee.value)] : []

    // Chamada à API real do Laravel / Supabase
    const apiResponse = await $fetch<any>(ENDPOINTS.tasks, {
      method: 'POST',
      retry: 0,
      baseURL,
      headers,
      body: {
        nome: title.value.trim(),
        descricao: description.value.trim(),
        prioridade: priority.value,
        data_prazo: deadline.value,
        ID_projeto: isGestorOrAdmin.value && selectedProject.value ? Number(selectedProject.value) : null,
        ID_equipe: isGestorOrAdmin.value && selectedTeam.value ? Number(selectedTeam.value) : null,
        matricula_colaborador: isGestorOrAdmin.value ? assigneeList : [],
        pessoal: !isGestorOrAdmin.value,
        subtarefas: subtasks.value,
      },
    })

    // Adiciona a resposta da API no estado local da tela
    if (
      workspaceId !== workspace.activeWorkspaceId.value ||
      sessionVersion !== auth.sessionVersion.value
    ) return

    await nuxtApp.runWithContext(() => fetchTasksFromSupabase(true))

    if (
      workspaceId !== workspace.activeWorkspaceId.value ||
      sessionVersion !== auth.sessionVersion.value
    ) return
    emit('created')
    closeModal()
  } catch (err: any) {
    console.error('Erro na API Supabase:', err)
    const backendError = err?.data?.errors ? Object.values(err.data.errors).flat().join(' ') : null
    errorMessage.value = backendError || err?.data?.message || err?.message || 'Erro ao atribuir tarefa no Supabase. Verifique os campos.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :dismissible="!isSubmitting"
    :ui="{ content: 'max-w-3xl overflow-hidden rounded-2xl' }"
  >
    <template #header>
      <div class="flex items-center justify-between w-full">
        <div class="flex items-center gap-3">
          <span
            class="grid size-10 place-items-center rounded-xl text-white"
            :class="isGestorOrAdmin ? 'bg-gradient-to-br from-amber-500 to-orange-500' : 'bg-gradient-to-br from-violet-500 to-indigo-600'"
          >
            <UIcon name="i-heroicons-clipboard-document-list" class="size-5" />
          </span>
          <div>
            <h2 class="font-bold text-slate-900 dark:text-slate-100">
              {{ isGestorOrAdmin ? 'Atribuir Nova Tarefa' : 'Nova Tarefa Pessoal' }}
            </h2>
            <p class="text-xs text-slate-500">Defina a atividade, responsável e prazo.</p>
          </div>
        </div>
        <UButton icon="i-heroicons-x-mark" color="neutral" variant="ghost" @click="closeModal" />
      </div>
    </template>

    <template #body>
      <!-- Alerta de Erro -->
      <div
        v-if="errorMessage"
        class="mb-4 p-3 bg-rose-100 border border-rose-400 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-2"
      >
        <span>⚠️</span>
        <span>{{ errorMessage }}</span>
      </div>

      <!-- Banner informativo dinâmico -->
      <div
        class="mb-4 flex items-center gap-3 rounded-xl px-4 py-3"
        :class="isGestorOrAdmin ? 'bg-amber-50 dark:bg-amber-950/30' : 'bg-violet-50 dark:bg-violet-950/30'"
      >
        <UIcon
          :name="isGestorOrAdmin ? 'i-heroicons-user-group' : 'i-heroicons-user-circle'"
          class="size-5 shrink-0"
          :class="isGestorOrAdmin ? 'text-amber-500' : 'text-violet-500'"
        />
        <p class="text-sm text-slate-600 dark:text-slate-300">
          <template v-if="isGestorOrAdmin">
            Você está criando uma tarefa corporativa e atribuindo ao <strong class="text-amber-600 dark:text-amber-400">colaborador selecionado</strong>.
          </template>
          <template v-else>
            Esta tarefa é pessoal e ficará visível <strong class="text-violet-600 dark:text-violet-400">apenas para você</strong>.
          </template>
        </p>
      </div>

      <div class="grid divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white md:grid-cols-[1.55fr_0.85fr] md:divide-x md:divide-y-0 dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-950/40">
        <!-- COLUNA ESQUERDA: Título, Descrição, Subtarefas -->
        <section class="space-y-5 p-5">
          <!-- Título -->
          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Título <span class="text-rose-500">*</span>
            </label>
            <UInput
              v-model="title"
              placeholder="Ex: Criar protótipo da dashboard"
              class="w-full"
              :class="{ 'ring-1 ring-rose-400 rounded-lg': errors.title }"
              :disabled="isSubmitting || isLoadingOptions"
            />
            <p v-if="errors.title" class="mt-1 text-xs text-rose-500">Campo obrigatório</p>
          </div>

          <!-- Descrição -->
          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">Descrição</label>
            <div class="relative">
              <UTextarea
                v-model="description"
                :rows="4"
                placeholder="Descreva o que precisa ser feito, objetivos e detalhes importantes..."
                class="w-full"
                :maxlength="1000"
                :disabled="isSubmitting || isLoadingOptions"
              />
              <span class="absolute bottom-2 right-3 text-xs text-slate-400">
                {{ description.length }}/1000
              </span>
            </div>
          </div>

          <!-- Subtarefas -->
          <div>
            <div class="mb-2 flex items-center justify-between">
              <h3 class="text-sm font-semibold text-slate-700 dark:text-slate-200">Subtarefas</h3>
            </div>
            <div class="flex gap-2">
              <UInput
                v-model="subtaskInput"
                class="flex-1"
                placeholder="Adicionar subtarefa"
                :disabled="isSubmitting || isLoadingOptions"
                @keydown="onSubtaskKeydown"
              />
              <UButton
                variant="outline"
                icon="i-heroicons-plus"
                :disabled="isSubmitting || !subtaskInput.trim()"
                @click="addSubtask"
              />
            </div>
            <div v-if="subtasks.length === 0" class="mt-3 flex flex-col items-center justify-center rounded-xl bg-slate-50 py-6 dark:bg-slate-800/50">
              <UIcon name="i-heroicons-clipboard-document-list" class="size-7 text-slate-300 dark:text-slate-600 mb-1.5" />
              <p class="text-xs font-medium text-slate-400 dark:text-slate-500">Nenhuma subtarefa adicionada</p>
            </div>
            <ul v-else class="mt-2 space-y-1.5 max-h-[140px] overflow-y-auto scroll-thin">
              <li
                v-for="(st, i) in subtasks"
                :key="st + '-' + i"
                draggable="true"
                class="flex items-center gap-2 rounded-lg border border-slate-100 bg-white px-3 py-2 text-sm text-slate-700 transition-all cursor-move hover:shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                :class="{ 'opacity-50': draggedIndex === i }"
                @dragstart="onDragStart(i, $event)"
                @dragenter.prevent="onDragEnter(i)"
                @dragover.prevent
                @dragend="onDragEnd"
              >
                <UIcon name="i-heroicons-bars-2" class="size-4 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0" />
                <input
                  v-model="subtasks[i]"
                  type="text"
                  class="flex-1 bg-transparent text-sm text-slate-700 outline-none border-b border-transparent focus:border-violet-500 hover:border-slate-200 transition-colors dark:text-slate-200"
                />
                <button type="button" class="text-slate-300 hover:text-rose-500 transition-colors shrink-0" @click="removeSubtask(i)">
                  <UIcon name="i-heroicons-x-mark" class="size-3.5" />
                </button>
              </li>
            </ul>
          </div>
        </section>

        <!-- COLUNA DIREITA: Responsável, Prioridade, Prazo, Projeto -->
        <aside class="space-y-5 bg-slate-50/60 p-5 dark:bg-slate-900/40">

          <template v-if="isGestorOrAdmin">
            <!-- Projeto (apenas para Gestor/Admin) -->
            <div>
              <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Projeto <span class="text-rose-500">*</span>
              </label>
              <div class="relative">
                <select
                  v-model="selectedProject"
                  class="w-full h-[38px] appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-sm text-slate-700 outline-none transition-colors focus:border-amber-500 focus:ring-1 focus:ring-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  :disabled="isSubmitting || isLoadingOptions"
                >
                  <option v-for="proj in availableProjects" :key="proj.id" :value="proj.id">
                    {{ proj.name }}
                  </option>
                </select>
                <UIcon name="i-heroicons-chevron-down" class="size-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <!-- Equipe (apenas para Gestor/Admin) -->
            <div>
              <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Equipe <span class="text-rose-500">*</span>
              </label>
              <div class="relative">
                <select
                  v-model="selectedTeam"
                  class="w-full h-[38px] appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-sm text-slate-700 outline-none transition-colors focus:border-amber-500 focus:ring-1 focus:ring-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  :disabled="isSubmitting || isLoadingOptions"
                >
                  <option v-for="team in availableTeams" :key="team.id" :value="team.id">
                    {{ team.name }}
                  </option>
                </select>
                <UIcon name="i-heroicons-chevron-down" class="size-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <!-- Responsável (apenas para Gestor/Admin) -->
            <div>
              <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Responsável <span class="text-rose-500">*</span>
              </label>
              <div class="relative">
                <select
                  v-model="selectedAssignee"
                  class="w-full h-[38px] appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-sm text-slate-700 outline-none transition-colors focus:border-amber-500 focus:ring-1 focus:ring-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  :disabled="isSubmitting || isLoadingOptions"
                >
                  <option v-for="user in availableAssignees" :key="user.id" :value="user.id">
                    {{ user.name }}
                  </option>
                </select>
                <UIcon name="i-heroicons-chevron-down" class="size-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </template>

          <template v-else>
            <!-- Responsável Fixo (Colaborador Pessoal) -->
            <div>
              <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">Responsável</label>
              <div class="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 opacity-75 cursor-not-allowed dark:border-slate-700 dark:bg-slate-900">
                <UAvatar

                  :alt="auth.user.value?.nome || 'Você'"
                  size="2xs"
                />
                <span class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ auth.user.value?.nome || 'Você' }}</span>
                <UIcon name="i-heroicons-lock-closed" class="size-3.5 text-slate-400 ml-auto shrink-0" />
              </div>
            </div>
          </template>

          <!-- Prioridade -->
          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Prioridade <span class="text-rose-500">*</span>
            </label>
            <div class="grid grid-cols-3 gap-1.5">
              <button
                v-for="p in priorityPills"
                :key="p.value"
                type="button"
                class="rounded-lg border px-2 py-2 text-xs font-semibold transition-colors"
                :class="priority === p.value
                  ? (isGestorOrAdmin ? 'border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300' : 'border-violet-400 bg-violet-50 text-violet-700 dark:border-violet-600 dark:bg-violet-500/15 dark:text-violet-300')
                  : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'"
                :disabled="isSubmitting || isLoadingOptions"
                @click="priority = p.value"
              >
                {{ p.label }}
              </button>
            </div>
            <p v-if="errors.priority" class="mt-1 text-xs text-rose-500">Selecione a prioridade</p>
          </div>

          <!-- Prazo -->
          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Prazo <span class="text-rose-500">*</span>
            </label>
            <UInput
              v-model="deadline"
              type="date"
              icon="i-heroicons-calendar-days"
              class="w-full"
              :class="{ 'ring-1 ring-rose-400 rounded-lg': errors.deadline || errors.deadlinePast }"
              :min="todayISO"
              :disabled="isSubmitting || isLoadingOptions"
            />
            <p v-if="errors.deadline" class="mt-1 text-xs text-rose-500">Campo obrigatório</p>
            <p v-else-if="errors.deadlinePast" class="mt-1 text-xs text-rose-500">A data deve ser hoje ou futura</p>
          </div>
        </aside>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="outline" @click="closeModal" :disabled="isSubmitting || isLoadingOptions">Cancelar</UButton>
        <UButton
          color="primary"
          variant="solid"
          class="bg-orange-500 hover:bg-orange-600 text-white"
          :disabled="isSubmitting || isLoadingOptions"
          :loading="isSubmitting"
          @click="createTask"
        >
          {{ isGestorOrAdmin ? 'Atribuir Tarefa' : 'Criar Tarefa' }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
