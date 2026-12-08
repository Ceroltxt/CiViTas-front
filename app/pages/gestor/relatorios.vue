<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useAuditLogs, useAuditLogFilters } from '~/composables/useAuditLogs'
import { ENDPOINTS } from '~/services/endpoints'
import type { AuditLog, AuditLogFilterOption } from '~/types'
import type { AuditLogQuery } from '~/services'

definePageMeta({ sidebarWidget: 'none' })

const { downloadCsv } = useApi()

const csvModalOpen = ref(false)

const perPage = ref(10)
const currentPage = ref(1)
const view = ref<'list' | 'grid'>('list')

const selectedProjeto = ref('todos')
const selectedEquipe = ref('todas')
const selectedGestor = ref('todos')
const selectedTarefa = ref('todas')
const selectedPeriodo = ref('')

const logs = ref<AuditLog[]>([])
const projetos = ref<AuditLogFilterOption[]>([])
const equipes = ref<AuditLogFilterOption[]>([])
const gestores = ref<AuditLogFilterOption[]>([])
const tarefas = ref<AuditLogFilterOption[]>([])

const loading = ref(false)
const exportando = ref(false)
const erro = ref('')

const projetoItems = computed(() => [
  { label: 'Todos', value: 'todos' },
  ...projetos.value.map(item => ({ label: item.name, value: item.id })),
])

const equipeItems = computed(() => [
  { label: 'Todas', value: 'todas' },
  ...equipes.value.map(item => ({ label: item.name, value: item.id })),
])

const gestorItems = computed(() => [
  { label: 'Todos', value: 'todos' },
  ...gestores.value.map(item => ({ label: item.name, value: item.id })),
])

const tarefaItems = computed(() => [
  { label: 'Todas', value: 'todas' },
  ...tarefas.value.map(item => ({ label: item.name, value: item.id })),
])

const periodoItems = [
  { label: 'Todos', value: '' },
  { label: 'Últimos 7 dias', value: '7' },
  { label: 'Últimos 30 dias', value: '30' },
]

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function buildQuery(): AuditLogQuery {
  const query: AuditLogQuery = {}

  if (selectedProjeto.value !== 'todos') {
    query.project_id = selectedProjeto.value
  }

  if (selectedEquipe.value !== 'todas') {
    query.team_id = selectedEquipe.value
  }

  if (selectedGestor.value !== 'todos') {
    query.manager_id = selectedGestor.value
  }

  if (selectedTarefa.value !== 'todas') {
    query.task_id = selectedTarefa.value
  }

  if (selectedPeriodo.value) {
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - Number(selectedPeriodo.value) + 1)

    query.start_date = formatDate(startDate)
    query.end_date = formatDate(endDate)
  }

  return query
}

async function loadFilters() {
  const options = await useAuditLogFilters()

  projetos.value = options.projects
  equipes.value = options.teams
  gestores.value = options.managers
  tarefas.value = options.tasks
}

async function loadLogs() {
  loading.value = true
  erro.value = ''

  try {
    logs.value = await useAuditLogs(buildQuery(), 100)
  } catch (error) {
    console.error('Erro ao carregar registros de auditoria:', error)
    logs.value = []
    erro.value = 'Não foi possível carregar o histórico de auditoria.'
  } finally {
    loading.value = false
  }
}

async function exportLogs() {
  exportando.value = true
  erro.value = ''

  try {
    const query: Record<string, unknown> = { ...buildQuery() }
    await downloadCsv(ENDPOINTS.auditLogsExport, query)
  } catch (error) {
    console.error('Erro ao exportar registros de auditoria:', error)
    erro.value = 'Não foi possível exportar os registros de auditoria.'
  } finally {
    exportando.value = false
  }
}

function actionColor(action: string): string {
  const normalized = action.toLowerCase()

  if (normalized.includes('cria') || normalized.includes('nova')) {
    return 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300'
  }

  if (normalized.includes('status')) {
    return 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
  }

  if (normalized.includes('prazo') || normalized.includes('data')) {
    return 'bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'
  }

  return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
}

function statusColor(status: string): string {
  const normalized = status.toLowerCase()

  if (normalized.includes('conclu')) {
    return 'text-emerald-600 dark:text-emerald-400'
  }

  if (normalized.includes('atras')) {
    return 'text-rose-600 dark:text-rose-400'
  }

  if (normalized.includes('pend')) {
    return 'text-amber-600 dark:text-amber-400'
  }

  return 'text-slate-500 dark:text-slate-400'
}

const totalPages = computed(() =>
  Math.max(1, Math.ceil(logs.value.length / Number(perPage.value))),
)

const paginatedLogs = computed(() => {
  const start = (currentPage.value - 1) * Number(perPage.value)

  return logs.value.slice(start, start + Number(perPage.value))
})

function previousPage() {
  currentPage.value = Math.max(1, currentPage.value - 1)
}

function nextPage() {
  currentPage.value = Math.min(totalPages.value, currentPage.value + 1)
}

watch(
  [selectedProjeto, selectedEquipe, selectedGestor, selectedTarefa, selectedPeriodo],
  () => {
    currentPage.value = 1
    loadLogs()
  },
)

watch(perPage, () => {
  currentPage.value = 1
})

onMounted(async () => {
  try {
    await loadFilters()
  } catch (error) {
    console.error('Erro ao carregar opções dos filtros:', error)
    erro.value = 'Não foi possível carregar as opções dos filtros.'
  }

  await loadLogs()
})
</script>

<template>
  <div class="space-y-5 p-4 sm:p-6">
    <!-- Cabeçalho -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="flex items-center gap-2 font-display text-2xl font-bold text-slate-800 dark:text-slate-100">
        Relatórios do Gestor
        <UIcon name="i-heroicons-document-chart-bar" class="size-6 text-violet-500" />
      </h1>

      <div class="flex items-center gap-3">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-heroicons-arrow-down-tray"
          label="Exportar Logs"
          :loading="exportando"
          :disabled="loading || logs.length === 0"
          class="border border-transparent shadow-sm font-medium text-slate-700 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-200 dark:hover:border-violet-800 dark:hover:bg-violet-950/30 dark:hover:text-violet-200 cursor-pointer"
          @click="exportLogs"
        />

        <!-- Modal de importação e exportação CSV -->
        <UModal
          v-model:open="csvModalOpen"
          :ui="{ content: 'sm:max-w-3xl' }"
        >
          <UButton
            color="neutral"
            variant="outline"
            icon="i-heroicons-document-arrow-up"
            aria-label="Abrir importação e exportação CSV"
            title="Importação e exportação CSV"
            class="border border-slate-200 text-slate-700 shadow-sm transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-violet-800 dark:hover:bg-violet-950/30 dark:hover:text-violet-200 cursor-pointer"
          />

          <template #content>
            <div class="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
              <div class="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 class="text-lg font-bold text-slate-800 dark:text-slate-100">
                    Importação e exportação CSV
                  </h2>
                  <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Gerencie os dados de projetos e tarefas por arquivos CSV.
                  </p>
                </div>

                <UButton
                  color="neutral"
                  variant="ghost"
                  icon="i-heroicons-x-mark"
                  aria-label="Fechar janela"
                  @click="csvModalOpen = false"
                />
              </div>

              <RelatoriosCsvActions />
            </div>
          </template>
        </UModal>

        <div class="h-6 w-px bg-slate-200 dark:bg-slate-800" />

        <span class="text-sm text-slate-500 font-medium">Itens:</span>
        <USelect
          v-model="perPage"
          :items="[5, 10, 25, 50]"
          class="w-18 border border-transparent shadow-sm font-medium text-slate-700 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-200 dark:hover:border-violet-800 dark:hover:bg-violet-950/30 dark:hover:text-violet-200 cursor-pointer"
        />

        <div class="flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            class="px-2.5 py-1.5"
            :class="view === 'list' ? 'bg-orange-500 text-white' : 'text-slate-400 bg-white dark:bg-slate-900'"
            aria-label="Visualização em lista"
            @click="view = 'list'"
          >
            <UIcon name="i-heroicons-bars-3" class="size-4" />
          </button>
          <button
            type="button"
            class="px-2.5 py-1.5"
            :class="view === 'grid' ? 'bg-orange-500 text-white' : 'text-slate-400 bg-white dark:bg-slate-900'"
            aria-label="Visualização em grade"
            @click="view = 'grid'"
          >
            <UIcon name="i-heroicons-squares-2x2" class="size-4" />
          </button>
        </div>
      </div>
    </div>

    <UiSectionCard class="p-0!">
      <!-- Filtros -->
      <div class="grid grid-cols-2 gap-4 p-5 md:grid-cols-3 lg:grid-cols-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400">Projetos</label>
          <USelect
            v-model="selectedProjeto"
            :items="projetoItems"
            trailing-icon="i-heroicons-chevron-down"
            class="w-full text-slate-600 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400">Equipes</label>
          <USelect
            v-model="selectedEquipe"
            :items="equipeItems"
            trailing-icon="i-heroicons-chevron-down"
            class="w-full text-slate-600 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400">Gestores</label>
          <USelect
            v-model="selectedGestor"
            :items="gestorItems"
            trailing-icon="i-heroicons-chevron-down"
            class="w-full text-slate-600 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400">Tarefas</label>
          <USelect
            v-model="selectedTarefa"
            :items="tarefaItems"
            trailing-icon="i-heroicons-chevron-down"
            class="w-full text-slate-600 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400">Período</label>
          <USelect
            v-model="selectedPeriodo"
            :items="periodoItems"
            trailing-icon="i-heroicons-chevron-down"
            class="w-full text-slate-600 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>
      </div>

      <div v-if="erro" class="px-5 py-3 text-sm text-rose-600 dark:text-rose-400">
        {{ erro }}
      </div>

      <!-- Tabela / Lista -->
      <div v-if="view === 'list'" class="overflow-x-auto">
        <table class="w-full border-collapse text-sm">
          <thead>
            <tr class="text-left text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
              <th class="px-6 py-4">Data</th>
              <th class="px-6 py-4">Usuário</th>
              <th class="px-6 py-4">Ação</th>
              <th class="px-6 py-4">Detalhes</th>
              <th class="px-6 py-4">Contexto</th>
              <th class="px-6 py-4">Gestão</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="log in paginatedLogs"
              :key="log.id"
              class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
            >
              <td class="px-6 py-5 text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap">
                {{ log.date }}
              </td>

              <td class="px-6 py-5 text-slate-600 dark:text-slate-300">
                {{ log.user }}
              </td>

              <td class="px-6 py-5">
                <span class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold" :class="actionColor(log.action)">
                  {{ log.action }}
                </span>
              </td>

              <td class="px-6 py-5 text-slate-600 dark:text-slate-300 max-w-xs font-medium">
                {{ log.details || '—' }}
              </td>

              <td class="px-6 py-5 text-slate-500 dark:text-slate-400 space-y-1 text-xs font-semibold">
                <div class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-briefcase" class="size-4 shrink-0 text-slate-400" />
                  <span>{{ log.project || '—' }}</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-user-group" class="size-4 shrink-0 text-slate-400" />
                  <span>{{ log.team || '—' }}</span>
                </div>
              </td>

              <td class="px-6 py-5 text-slate-500 dark:text-slate-400 space-y-1 text-xs font-semibold">
                <div class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-user" class="size-4 shrink-0 text-slate-400" />
                  <span>{{ log.manager || '—' }}</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-tag" class="size-4 shrink-0" :class="statusColor(log.status)" />
                  <span>{{ log.status || '—' }}</span>
                </div>
              </td>
            </tr>

            <tr v-if="!loading && paginatedLogs.length === 0">
              <td colspan="6" class="px-6 py-10 text-center text-slate-400">
                Nenhum registro de auditoria encontrado.
              </td>
            </tr>

            <tr v-if="loading">
              <td colspan="6" class="px-6 py-10 text-center text-slate-400">
                Carregando registros...
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Grade / Grid -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
        <div
          v-for="log in paginatedLogs"
          :key="log.id"
          class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm hover:shadow-md transition-all"
        >
          <div class="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2 gap-2">
            <span class="text-xs font-bold text-slate-400">{{ log.date }}</span>
            <span class="text-xs font-bold text-slate-500">{{ log.user }}</span>
          </div>

          <div class="mb-3">
            <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="actionColor(log.action)">
              {{ log.action }}
            </span>
          </div>

          <p class="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">
            {{ log.details || '—' }}
          </p>

          <div class="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-400">Projeto:</span>
              <span>{{ log.project || '—' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-400">Equipe:</span>
              <span>{{ log.team || '—' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-400">Gestor:</span>
              <span>{{ log.manager || '—' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 pb-2">
              <span class="text-slate-400">Status:</span>
              <span :class="statusColor(log.status)">{{ log.status || '—' }}</span>
            </div>
          </div>
        </div>

        <div v-if="loading" class="col-span-full py-10 text-center text-slate-400">
          Carregando registros...
        </div>

        <div v-else-if="paginatedLogs.length === 0" class="col-span-full py-10 text-center text-slate-400">
          Nenhum registro de auditoria encontrado.
        </div>
      </div>

      <!-- Paginação -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 dark:border-slate-800">
        <span class="text-sm text-slate-500 dark:text-slate-400">
          {{ logs.length }} registro(s) encontrado(s)
        </span>

        <div class="flex items-center gap-2">
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            label="Anterior"
            :disabled="currentPage <= 1 || loading"
            @click="previousPage"
          />
          <span class="text-sm text-slate-500 dark:text-slate-400">
            Página {{ currentPage }} de {{ totalPages }}
          </span>
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            label="Próxima"
            :disabled="currentPage >= totalPages || loading"
            @click="nextPage"
          />
        </div>
      </div>
    </UiSectionCard>
  </div>
</template>