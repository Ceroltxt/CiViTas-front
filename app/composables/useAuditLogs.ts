import {
  fetchAuditLogFilters,
  fetchAuditLogs,
  type AuditLogQuery,
} from '~/services'

/**
 * Busca os registros reais do histórico de auditoria.
 *
 * Aceita filtros opcionais e um limite de registros.
 */
export function useAuditLogs(
  filters: AuditLogQuery = {},
  count = 100,
) {
  return fetchAuditLogs(filters, count)
}

/**
 * Busca as opções disponíveis para os filtros do relatório.
 */
export function useAuditLogFilters() {
  return fetchAuditLogFilters()
}