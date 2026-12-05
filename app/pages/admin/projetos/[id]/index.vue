<script setup lang="ts">
import type { CalendarEvent, PriorityKey, StatusKey, Task } from '~/types'
import { MONTHS_SHORT, formatMonthLabel } from '~/utils/date'
definePageMeta({ sidebarWidget: 'project' })
const route = useRoute()
const project = computed(() => useUserProjects().find(item => item.id === route.params.id))
const tasks = useTasksRef()
const activeView = ref<'lista' | 'kanban' | 'gantt' | 'calendario'>('lista')
const search = ref('')
const statuses = ref<StatusKey[]>([])
const priorities = ref<PriorityKey[]>([])
const calendar = ref({ year: 2026, month: 7 })
const showTasks = ref(false)
if (!project.value) await navigateTo('/admin/projetos')
const descriptions: Record<string, string> = { p1: 'Revitalização e acompanhamento das entregas da praça central.', p2: 'Planejamento das manutenções preventivas da frota municipal.', p3: 'Revisão técnica e documental dos processos de licitação.', p4: 'Evolução dos serviços digitais voltados ao cidadão.', p5: 'Organização, análise e aprovação de alvarás.', p6: 'Acompanhamento de melhorias na infraestrutura urbana.' }
const projectStatuses: Record<string, string> = { p1: 'Ativo', p2: 'Planejamento', p3: 'Concluído', p4: 'Pausado', p5: 'Cancelado', p6: 'Ativo' }
const projectTasks = computed<Task[]>(() => tasks.value.filter(task => !task.personal && String(task.projectId) === String(route.params.id)))
const filtered = computed(() => projectTasks.value.filter(task => (!search.value || task.title.toLowerCase().includes(search.value.toLowerCase())) && (!statuses.value.length || statuses.value.includes(task.status)) && (!priorities.value.length || priorities.value.includes(task.priority))))
const done = computed(() => projectTasks.value.filter(task => task.status === 'concluido').length)
const progress = computed(() => projectTasks.value.filter(task => task.status === 'em-andamento').length)
const delayed = computed(() => projectTasks.value.filter(task => task.status === 'atrasado').length)
const views = [{ id: 'lista', label: 'Lista', icon: 'i-heroicons-list-bullet' }, { id: 'kanban', label: 'Kanban', icon: 'i-heroicons-squares-2x2' }, { id: 'gantt', label: 'Gantt', icon: 'i-heroicons-bars-3-bottom-left' }, { id: 'calendario', label: 'Calendário', icon: 'i-heroicons-calendar-days' }] as const
const events = computed<CalendarEvent[]>(() => filtered.value.flatMap(task => {
 if (!task.dueDate) return []
 const [day, monthText] = task.dueDate.split(' ')
 if (MONTHS_SHORT.findIndex(item => item.toLowerCase() === monthText?.slice(0, 3).toLowerCase()) !== calendar.value.month) return []
 const colors: Record<PriorityKey, CalendarEvent['color']> = { critica: 'pink', alta: 'violet', media: 'blue', baixa: 'green' }
 return [{ id: task.id, title: task.title, startDay: Number(day), length: 1, color: colors[task.priority] }]
}))
function toggleStatus(status: StatusKey) { statuses.value = statuses.value.includes(status) ? statuses.value.filter(item => item !== status) : [...statuses.value, status] }
function togglePriority(priority: PriorityKey) { priorities.value = priorities.value.includes(priority) ? priorities.value.filter(item => item !== priority) : [...priorities.value, priority] }
function shiftMonth(offset: number) { const date = new Date(calendar.value.year, calendar.value.month + offset, 1); calendar.value = { year: date.getFullYear(), month: date.getMonth() } }
function projectTone(color: string) {
  const tones: Record<string, { surface: string, text: string, border: string }> = {
    'bg-blue-500': { surface: 'bg-blue-50 dark:bg-blue-500/10', text: 'text-blue-500', border: 'border-blue-400' },
    'bg-violet-500': { surface: 'bg-violet-50 dark:bg-violet-500/10', text: 'text-violet-500', border: 'border-violet-400' },
    'bg-amber-400': { surface: 'bg-amber-50 dark:bg-amber-500/10', text: 'text-amber-500', border: 'border-amber-400' },
    'bg-pink-500': { surface: 'bg-pink-50 dark:bg-pink-500/10', text: 'text-pink-500', border: 'border-pink-400' },
    'bg-cyan-500': { surface: 'bg-cyan-50 dark:bg-cyan-500/10', text: 'text-cyan-500', border: 'border-cyan-400' },
    'bg-indigo-500': { surface: 'bg-indigo-50 dark:bg-indigo-500/10', text: 'text-indigo-500', border: 'border-indigo-400' },
  }
  return tones[color] ?? { surface: 'bg-slate-50 dark:bg-slate-800', text: 'text-slate-500', border: 'border-slate-400' }
}

const teamColorMap: Record<string, { bg: string, text: string }> = {
  'bg-violet-600': { bg: 'bg-violet-100 dark:bg-violet-500/20', text: 'text-violet-700 dark:text-violet-300' },
  'bg-emerald-500': { bg: 'bg-emerald-100 dark:bg-emerald-500/20', text: 'text-emerald-700 dark:text-emerald-300' },
  'bg-orange-500': { bg: 'bg-orange-100 dark:bg-orange-500/20', text: 'text-orange-700 dark:text-orange-300' },
  'bg-blue-500': { bg: 'bg-blue-100 dark:bg-blue-500/20', text: 'text-blue-700 dark:text-blue-300' },
  'bg-amber-500': { bg: 'bg-amber-100 dark:bg-amber-500/20', text: 'text-amber-700 dark:text-amber-300' },
  'bg-pink-500': { bg: 'bg-pink-100 dark:bg-pink-500/20', text: 'text-pink-700 dark:text-pink-300' },
  'bg-cyan-500': { bg: 'bg-cyan-100 dark:bg-cyan-500/20', text: 'text-cyan-700 dark:text-cyan-300' },
}
function teamTone(color: string) {
  return teamColorMap[color] ?? { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300' }
}
const isCreateTeamOpen = ref(false)
const refreshProjects = () => fetchUserProjectsFromSupabase(true)

// ─── Team Actions ────────────────────────────────────────────────────────────
import { deleteTeamFromSupabase } from '~/composables/useTeamsData'

const isEditTeamOpen = ref(false)
const selectedTeamToEdit = ref<any>(null)

const isDeleteTeamOpen = ref(false)
const selectedTeamToDelete = ref<any>(null)
const isDeletingTeam = ref(false)
const toast = useToast()
const router = useRouter()

function openEditTeam(team: any) {
  selectedTeamToEdit.value = team
  isEditTeamOpen.value = true
}

function openDeleteTeam(team: any) {
  selectedTeamToDelete.value = team
  isDeleteTeamOpen.value = true
}

function handleTeamUpdated() {
  refreshProjects()
}

async function confirmDeleteTeam() {
  if (!selectedTeamToDelete.value) return
  isDeletingTeam.value = true

  const success = await deleteTeamFromSupabase(selectedTeamToDelete.value.id)
  isDeletingTeam.value = false

  if (success) {
    toast.add({
      title: 'Equipe excluída',
      description: 'A equipe foi excluída permanentemente.',
      color: 'success',
      icon: 'i-heroicons-check-circle'
    })
    isDeleteTeamOpen.value = false
    selectedTeamToDelete.value = null
    refreshProjects()
  } else {
    toast.add({
      title: 'Erro',
      description: 'Não foi possível excluir a equipe.',
      color: 'error',
      icon: 'i-heroicons-x-circle'
    })
  }
}

function getTeamDropdownItems(team: any) {
  return [[
    {
      label: 'Editar Equipe',
      icon: 'i-heroicons-pencil-square',
      onSelect() {
        openEditTeam(team)
      }
    },
    {
      label: 'Excluir Equipe',
      icon: 'i-heroicons-trash',
      color: 'error' as const,
      onSelect() {
        openDeleteTeam(team)
      }
    }
  ]]
}

function goTeam(teamId: string) {
  router.push(`/admin/projetos/${project.value?.id}/equipe/${teamId}`)
}

const canMoveKanban = computed(() => !!project.value)

const isMovingTask = ref(false)
const kanbanToast = useToast()

async function handleKanbanMove(taskId: string, status: StatusKey) {
  if (!canMoveKanban.value || isMovingTask.value) return

  const task = projectTasks.value.find(
    item => String(item.id) === String(taskId)
  )

  if (!task || task.status === status) return

  if (!['a-fazer', 'em-andamento', 'em-revisao', 'concluido'].includes(status)) {
    kanbanToast.add({
      title: 'Movimentação indisponível',
      description: 'Este status não pode ser definido pelo Kanban.',
      color: 'warning',
    })
    return
  }

  isMovingTask.value = true

  try {
    const updated = await updateTaskStatusInSupabase(
      taskId,
      status,
      'project-kanban'
    )

    if (!updated) {
      kanbanToast.add({
        title: 'Não foi possível mover a tarefa',
        description: 'Verifique as permissões e o status selecionado.',
        color: 'error',
      })
      return
    }

    await fetchUserProjectsFromSupabase(true)

    kanbanToast.add({
      title: updated.status === status
        ? 'Status atualizado'
        : 'Tarefa atualizada',
      description: updated.status === status
        ? 'A movimentação foi salva.'
        : 'O status exibido segue as regras de prazo do sistema.',
      color: 'success',
    })
  } finally {
    isMovingTask.value = false
  }
}

</script>

<template>
 <div v-if="project" class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
  <UButton to="/admin/projetos" color="neutral" variant="link" icon="i-heroicons-arrow-left" label="Voltar para projetos" class="!p-0 text-slate-500" />
  <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
   <div class="flex flex-col gap-5 lg:flex-row lg:justify-between">
    <div class="flex gap-4"><span class="grid size-13 shrink-0 place-items-center rounded-2xl" :class="[projectTone(project.color).surface, projectTone(project.color).text]"><UIcon name="i-heroicons-folder" class="size-6" /></span><div><div class="flex gap-2"><span class="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{{ projectStatuses[project.id] }}</span><span class="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-600">Alto impacto</span></div><h1 class="mt-2 font-display text-2xl font-bold text-slate-800 dark:text-slate-100">{{ project.name }}</h1><p class="mt-1 text-sm text-slate-500">{{ descriptions[project.id] }}</p></div></div>
    <div class="grid size-20 place-items-center rounded-full border-[6px] text-xl font-bold text-slate-800 dark:text-slate-100" :class="projectTone(project.color).border">{{ project.progress }}%</div>
   </div>
   <div class="mt-5 grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3"><p class="flex gap-2 text-slate-500"><UIcon name="i-heroicons-user-circle" class="size-5" /><span><small class="block text-xs text-slate-400">Responsável</small><strong class="text-slate-700 dark:text-slate-200">{{ project?.gestor?.name || 'Não definido' }}</strong></span></p><p class="flex gap-2 text-slate-500"><UIcon name="i-heroicons-calendar-days" class="size-5" /><span><small class="block text-xs text-slate-400">Prazo</small><strong class="text-slate-700 dark:text-slate-200">{{ project.data_previsao_fim || "Não definido" }}</strong></span></p><p class="flex gap-2 text-slate-500"><UIcon name="i-heroicons-bullseye" class="size-5" /><span><small class="block text-xs text-slate-400">Meta</small><strong class="text-slate-700 dark:text-slate-200">{{ project?.meta || "Nenhuma meta definida" }}</strong></span></p></div>
  </section>
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4"><div v-for="stat in [{ label: 'Total', value: projectTasks.length, icon: 'i-heroicons-chart-bar' }, { label: 'Concluídas', value: done, icon: 'i-heroicons-check-circle' }, { label: 'Em andamento', value: progress, icon: 'i-heroicons-clock' }, { label: 'Atrasadas', value: delayed, icon: 'i-heroicons-exclamation-triangle' }]" :key="stat.label" class="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div class="flex items-center gap-3"><span class="grid size-9 place-items-center rounded-lg bg-orange-50 text-orange-600"><UIcon :name="stat.icon" class="size-4" /></span><div><p class="text-xl font-bold text-slate-800 dark:text-slate-100">{{ stat.value }}</p><p class="text-xs text-slate-500">{{ stat.label }}</p></div></div></div></div>

  <!-- Equipes do projeto -->
  <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
   <div class="flex items-center justify-between">
    <div class="flex items-center gap-2">
     <UIcon name="i-heroicons-user-group" class="size-5 text-violet-500" />
     <h2 class="font-semibold text-slate-800 dark:text-slate-100">Equipes do projeto</h2>
    </div>
    <UButton
      v-if="['Administrador', 'Admin'].includes(useCurrentUser().role ?? '')"
      color="primary"
      variant="solid"
      size="sm"
      icon="i-heroicons-plus"
      label="Criar Equipe"
      @click="() => { isCreateTeamOpen = true }"
    />
   </div>
   <div v-if="project.teams?.length" class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
     <article
      v-for="team in project.teams"
      :key="team.id"
      @click="goTeam(team.id)"
      class="group relative flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600"
     >
      <span class="grid size-10 shrink-0 place-items-center rounded-lg text-sm font-bold text-white" :class="team.color || 'bg-violet-500'">
       {{ team.initial || (team.name || 'EQ').substring(0,2).toUpperCase() }}
      </span>
      <div class="min-w-0 flex-1">
       <div class="flex items-center gap-2">
        <p class="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{{ team.name }}</p>
        <span class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold" :class="[teamTone(team.color || 'bg-violet-500').bg, teamTone(team.color || 'bg-violet-500').text]">{{ team.role || 'Membro' }}</span>
       </div>
       <p class="mt-0.5 text-xs text-slate-400">{{ team.memberCount ?? 0 }} membros</p>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <UIcon name="i-heroicons-chevron-right" class="size-4 shrink-0 text-slate-300" />

        <UDropdownMenu
          v-if="['Administrador', 'Admin'].includes(useCurrentUser().role ?? '')"
          :items="getTeamDropdownItems(team)"
        >
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            icon="i-heroicons-ellipsis-vertical"
            aria-label="Ações da equipe"
            class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            @click.stop
          />
        </UDropdownMenu>
      </div>
     </article>
   </div>
   <div v-else class="mt-4 text-center py-6 text-sm text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
     Este projeto ainda não possui nenhuma equipe.
   </div>
  </section>

  <!-- Tarefas do projeto (escondidas por padrão) -->
  <section class="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
   <div class="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
    <div class="flex items-center gap-2">
     <h2 class="font-semibold text-slate-800 dark:text-slate-100">Tarefas do projeto</h2>
     <button
      type="button"
      class="grid size-6 place-items-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
      :title="showTasks ? 'Esconder tarefas' : 'Mostrar tarefas'"
      @click="showTasks = !showTasks"
     >
      <UIcon
       :name="showTasks ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'"
       class="size-4"
      />
     </button>
    </div>
    <div v-if="showTasks" class="flex gap-1 overflow-x-auto"><button v-for="view in views" :key="view.id" type="button" class="relative flex shrink-0 items-center gap-1.5 px-3 py-2 text-sm font-semibold after:absolute after:bottom-0 after:inset-x-3 after:h-0.5" :class="activeView === view.id ? 'text-orange-600 after:bg-orange-500' : 'text-slate-400 hover:text-slate-600'" @click="activeView = view.id"><UIcon :name="view.icon" class="size-4" />{{ view.label }}</button></div>
   </div>
   <div v-if="showTasks" class="space-y-3 p-4"><div class="flex flex-wrap gap-2"><UInput v-model="search" icon="i-heroicons-magnifying-glass" placeholder="Buscar tarefas" class="w-full sm:w-56" /><UPopover><UButton color="neutral" variant="outline" size="sm" icon="i-heroicons-list-bullet" :label="statuses.length ? String(statuses.length) + ' status' : 'Status: todos'" /><template #content><div class="w-56 p-2"><button v-for="status in useStatusOptions()" :key="status.value" class="flex w-full items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-slate-50" @click="toggleStatus(status.value)"><span>{{ status.label }}</span><UIcon v-if="statuses.includes(status.value)" name="i-heroicons-check" class="size-4 text-orange-500" /></button></div></template></UPopover><UPopover><UButton color="neutral" variant="outline" size="sm" icon="i-heroicons-flag" :label="priorities.length ? String(priorities.length) + ' prioridades' : 'Prioridade: todas'" /><template #content><div class="w-52 p-2"><button v-for="priority in usePriorityOptions()" :key="priority.value" class="flex w-full items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-slate-50" @click="togglePriority(priority.value)"><span>{{ priority.label }}</span><UIcon v-if="priorities.includes(priority.value)" name="i-heroicons-check" class="size-4 text-orange-500" /></button></div></template></UPopover></div>
    <TarefasTaskTable v-if="activeView === 'lista' && filtered.length" :tasks="filtered" team-mode :teams="project.teams" />
    <div v-else-if="activeView === 'lista'" class="py-12 text-center text-sm text-slate-400">Nenhuma tarefa encontrada.</div>
    <QuadrosKanbanBoard
      v-else-if="activeView === 'kanban'"
      :tasks="filtered"
      :interactive="canMoveKanban && !isMovingTask"
      all-statuses
      @move="handleKanbanMove"
    />
    <QuadrosGanttChart v-else-if="activeView === 'gantt'" :tasks="filtered" />
    <div v-else class="space-y-3"><div class="flex items-center justify-between"><h3 class="font-semibold text-slate-700">{{ formatMonthLabel(calendar.year, calendar.month) }}</h3><div class="flex gap-1"><UButton color="neutral" variant="ghost" size="sm" icon="i-heroicons-chevron-left" @click="shiftMonth(-1)" /><UButton color="neutral" variant="ghost" size="sm" icon="i-heroicons-chevron-right" @click="shiftMonth(1)" /></div></div><CalendarioCalendarMonth :year="calendar.year" :month="calendar.month" :events="events" /></div>
   </div>
  </section>
 </div>
  <ModalCreateTeam
    v-if="project"
    v-model:open="isCreateTeamOpen"
    :project-id="project.id"
    @created="refreshProjects"
  />

  <ModalEditTeam
    v-if="selectedTeamToEdit"
    v-model:open="isEditTeamOpen"
    :team="selectedTeamToEdit"
    @updated="handleTeamUpdated"
  />

  <ModalConfirmDeleteTeam
    v-if="selectedTeamToDelete"
    v-model:open="isDeleteTeamOpen"
    :team-name="selectedTeamToDelete.name || selectedTeamToDelete.nome"
    :is-deleting="isDeletingTeam"
    @confirm="confirmDeleteTeam"
  />
</template>