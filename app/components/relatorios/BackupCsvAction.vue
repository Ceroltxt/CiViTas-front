<script setup lang="ts">
import { ref } from 'vue'
import { useApi } from '~/composables/useApi'

const { downloadCsv } = useApi()

const exportando = ref(false)
const erro = ref('')

async function exportarBackup() {
  exportando.value = true
  erro.value = ''

  try {
    await downloadCsv(
      '/projects/backup/export',
      {},
      'backup-projetos-completo.csv',
    )
  } catch (error) {
    console.error('Erro ao exportar backup completo:', error)
    erro.value =
      'Não foi possível exportar o backup. Verifique se você é administrador e se o workspace está ativo.'
  } finally {
    exportando.value = false
  }
}
</script>

<template>
  <div class="space-y-2 rounded-lg border border-violet-200 bg-violet-50 p-4 dark:border-violet-900 dark:bg-violet-950/20">
    <div>
      <h3 class="font-semibold text-slate-800 dark:text-slate-100">
        Backup completo de projetos
      </h3>

      <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Exporte projetos, equipes, tarefas, subtarefas e vínculos de colaboradores
        em um único arquivo CSV, sem restrição de período.
      </p>
    </div>

    <button
      type="button"
      :disabled="exportando"
      class="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
      @click="exportarBackup"
    >
      {{ exportando ? 'Gerando backup...' : 'Exportar backup completo' }}
    </button>

    <p
      v-if="erro"
      role="alert"
      class="text-sm text-red-600 dark:text-red-400"
    >
      {{ erro }}
    </p>
  </div>
</template>