/**
 * Mapa central de endpoints da API.
 *
 * A URL base vem de runtimeConfig.public.apiBase.
 */
export const ENDPOINTS = {
  // Autenticação
  login: '/auth/login',
  register: '/auth/register',
  logout: '/auth/logout',
  meAuth: '/auth/me',
  resendVerification: '/auth/resend-verification',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',

  // Workspaces
  workspaces: '/workspaces',

  // Usuário
  currentUser: '/me',
  currentProject: '/me/current-project',
  navigation: '/navigation',
  notifications: '/notifications',
  notificationsUnreadCount: '/notifications/unread-count',
  notificationsReadAll: '/notifications/read-all',

  // Dashboard
  dashboardMetrics: '/dashboard/metrics',
  agenda: '/dashboard/agenda',
  ranking: '/dashboard/ranking',
  projects: '/dashboard/projects',

  // Equipes e tarefas
  clickupImportPreview: '/clickup/import/preview',
  clickupImportConfirm: '/clickup/import/confirm',
  teams: '/teams',
  tasks: '/tasks',
  projectsExport: '/projects/export',
  tasksExport: '/tasks/export',
  tasksImportPreview: '/tasks/import/preview',
  tasksImportConfirm: '/tasks/import/confirm',
  projectsImportPreview: '/projects/import/preview',
  projectsImportConfirm: '/projects/import/confirm',
  boardTasks: '/board/tasks',
  timeline: '/board/timeline',

  // Calendário
  calendarEvents: '/calendar/events',

  // Administração
  auditLogs: '/audit-logs',
  auditLogsExport: '/audit-logs/export',
  auditLogsFilters: '/audit-logs/filters',
  adminDashboard: '/admin/dashboard',
} as const

export type EndpointKey = keyof typeof ENDPOINTS
