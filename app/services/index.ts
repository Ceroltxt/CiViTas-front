/**
 * Camada de serviços — ponto único de acesso a dados do app.
 *
 * Cada função abaixo busca uma entidade do backend (validando a resposta) e,
 * enquanto não há backend, devolve o mock equivalente.
 */
import { ENDPOINTS } from './endpoints'
import { useApi } from './http'
import { useNotificationApi } from './notifications'
import {
  agendaItemSchema,
  auditLogsSchema,
  auditLogFilterOptionsSchema,
  calendarEventsSchema,
  currentProjectSchema,
  dashboardMetricSchema,
  navigationSchema,
  projectProgressSchema,
  rankingEntrySchema,
  tasksSchema,
  teamSummarySchema,
  timelineGroupsSchema,
  userSummarySchema,
} from '~/schemas'
import { v } from '~/utils/validation'
import {
  mockAdminDashboard,
  mockAgenda,
  mockBoardTasks,
  mockCalendarEvents,
  mockCurrentProject,
  mockCurrentUser,
  mockDashboardMetrics,
  mockNavigation,
  mockProjects,
  mockRanking,
  mockTasks,
  mockTeams,
  mockTimeline,
} from '~/mocks'
import type { InicioOverview, Task, AuditLogFilterOptions } from '~/types'
import { getNavigationForRole, resolveAppRole } from '~/utils/navigation'

export interface AuditLogQuery {
  start_date?: string
  end_date?: string
  project_id?: string
  team_id?: string
  manager_id?: string
  task_id?: string
}

export function fetchCurrentUser() {
  return useApi().get(ENDPOINTS.currentUser, userSummarySchema, () => mockCurrentUser)
}

export function fetchCurrentProject() {
  return useApi().get(ENDPOINTS.currentProject, currentProjectSchema, () => mockCurrentProject)
}

export function fetchNavigation() {
  return useApi().get(ENDPOINTS.navigation, navigationSchema, async () => {
    const user = await fetchCurrentUser()
    return getNavigationForRole(resolveAppRole(user.role))
  })
}

export async function fetchNotifications() {
  const response = await useNotificationApi().fetchPage()
  return response.data
}

export function fetchTasks() {
  return useApi().get<Task[]>(ENDPOINTS.tasks, tasksSchema, () => mockTasks)
}

export function fetchBoardTasks() {
  return useApi().get<Task[]>(ENDPOINTS.boardTasks, tasksSchema, () => mockBoardTasks)
}

export function fetchTimeline() {
  return useApi().get(ENDPOINTS.timeline, timelineGroupsSchema, () => mockTimeline)
}

export function fetchCalendarEvents() {
  return useApi().get(ENDPOINTS.calendarEvents, calendarEventsSchema, () => mockCalendarEvents)
}

/**
 * Busca registros reais de auditoria com os filtros selecionados.
 */
export function fetchAuditLogs(
  filters: AuditLogQuery = {},
  count = 100,
  api = useApi(),
) {
  const query = Object.fromEntries(
    Object.entries({
      ...filters,
      limit: count,
    }).filter(([, value]) => value !== undefined && value !== ''),
  )

  return api.get(ENDPOINTS.auditLogs, auditLogsSchema, () => [], {
    query,
  })
}

/**
 * Busca as opções disponíveis para os filtros de auditoria.
 */
export function fetchAuditLogFilters(api = useApi()) {
  return api.get(
    ENDPOINTS.auditLogsFilters,
    auditLogFilterOptionsSchema,
    (): AuditLogFilterOptions => ({
      projects: [],
      teams: [],
      managers: [],
      tasks: [],
    }),
  )
}

export function fetchRanking(month?: string, api = useApi()) {
  return api.get(
    ENDPOINTS.ranking,
    v.array(rankingEntrySchema),
    () => mockRanking,
    { query: month ? { month } : undefined },
  )
}

/**
 * Agregado da tela inicial.
 */
export async function fetchInicioOverview(): Promise<InicioOverview> {
  const { get } = useApi()

  const [metrics, agenda, ranking, projects, teams] = await Promise.all([
    get(ENDPOINTS.dashboardMetrics, v.array(dashboardMetricSchema), () => mockDashboardMetrics),
    get(ENDPOINTS.agenda, v.array(agendaItemSchema), () => mockAgenda),
    get(ENDPOINTS.ranking, v.array(rankingEntrySchema), () => mockRanking),
    get(ENDPOINTS.projects, v.array(projectProgressSchema), () => v.array(projectProgressSchema).parse(mockProjects)),
    get(ENDPOINTS.teams, v.array(teamSummarySchema), () => mockTeams),
  ])

  return { metrics, agenda, ranking, projects, teams }
}

export async function fetchAdminDashboard() {
  return mockAdminDashboard
}
