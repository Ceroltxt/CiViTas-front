<script setup lang="ts">
import type { AuditLog } from '~/types'

defineProps<{ logs: AuditLog[] }>()

const columns = [
  'Data',
  'Usuário',
  'Ação',
  'Detalhes',
  'Tarefa',
  'Projeto',
  'Equipe',
  'Gestor',
  'Status',
]
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full border-collapse text-sm">
      <thead>
        <tr class="text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
          <th v-for="col in columns" :key="col" class="px-5 py-3">
            {{ col }}
          </th>
        </tr>
      </thead>

      <tbody>
        <tr
          v-for="(log, index) in logs"
          :key="log.id"
          class="border-t border-slate-100 dark:border-slate-800"
          :class="index % 2 === 1 ? 'bg-slate-50/70 dark:bg-slate-800/40' : ''"
        >
          <td class="px-5 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
            {{ log.date }}
          </td>

          <td class="px-5 py-4 text-slate-600 dark:text-slate-300">
            {{ log.user }}
          </td>

          <td class="px-5 py-4 text-slate-600 dark:text-slate-300">
            {{ log.action }}
          </td>

          <td class="px-5 py-4 text-slate-600 dark:text-slate-300">
            {{ log.details || '—' }}
          </td>

          <td class="px-5 py-4 text-slate-600 dark:text-slate-300">
            {{ log.task || '—' }}
          </td>

          <td class="px-5 py-4 text-slate-600 dark:text-slate-300">
            {{ log.project || '—' }}
          </td>

          <td class="px-5 py-4 text-slate-600 dark:text-slate-300">
            {{ log.team || '—' }}
          </td>

          <td class="px-5 py-4 text-slate-600 dark:text-slate-300">
            {{ log.manager || '—' }}
          </td>

          <td class="px-5 py-4 text-slate-600 dark:text-slate-300">
            {{ log.status || '—' }}
          </td>
        </tr>

        <tr v-if="logs.length === 0">
          <td
            :colspan="columns.length"
            class="px-5 py-10 text-center text-slate-400"
          >
            Nenhum registro de auditoria encontrado.
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>