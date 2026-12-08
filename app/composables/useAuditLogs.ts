import { useApi } from '~/services/http'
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
  api = useApi(),
) {
  return fetchAuditLogs(filters, count, api)
}

/**
 * Busca as opções disponíveis para os filtros do relatório.
 */
export function useAuditLogFilters(api = useApi()) {
  return fetchAuditLogFilters(api)
}