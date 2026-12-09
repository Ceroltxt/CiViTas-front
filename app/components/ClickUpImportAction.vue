<script setup lang="ts">
import { ref } from 'vue'
import { useApi } from '~/composables/useApi'
import { ENDPOINTS } from '~/services/endpoints'

interface ImportRow {
  line: number
  name: string
  valid: boolean
  errors: string[]
}

interface PreviewResult {
  valid: boolean
  total_rows: number
  valid_rows: number
  invalid_rows: number
  projects_count: number
  tasks_count: number
  subtasks_count: number
  rows: ImportRow[]
  warnings: string[]
}

interface ConfirmResult {
  valid: boolean
  imported_projects: number
  imported_tasks: number
  imported_subtasks: number
  project_ids: number[]
  task_ids: number[]
  warnings: string[]
}

const { postFile } = useApi()

const arquivo = ref<File | null>(null)
const previa = ref<PreviewResult | null>(null)
const resultado = ref<ConfirmResult | null>(null)

const validando = ref(false)
const importando = ref(false)
const erro = ref('')

function selecionarArquivo(event: Event) {
  const target = event.target as HTMLInputElement

  arquivo.value = target.files?.[0] ?? null
  previa.value = null
  resultado.value = null
  erro.value = ''
}

function extrairMensagemErro(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Não foi possível processar o arquivo.'
  }

  const fetchError = error as {
    data?: {
      message?: string
      errors?: Record<string, string[]>
    }
    response?: {
      _data?: {
        message?: string
        errors?: Record<string, string[]>
      }
    }
  }

  const data = fetchError.data ?? fetchError.response?._data

  if (data?.message) {
    return data.message
  }

  const validationErrors = data?.errors

  if (validationErrors) {
    return Object.values(validationErrors).flat().join(' ')
  }

  return 'Não foi possível processar o arquivo. Verifique o CSV e tente novamente.'
}

async function validarArquivo() {
  if (!arquivo.value) {
    erro.value = 'Selecione um arquivo CSV primeiro.'
    return
  }

  validando.value = true
  erro.value = ''
  previa.value = null
  resultado.value = null

  try {
    previa.value = await postFile<PreviewResult>(
      ENDPOINTS.clickupImportPreview,
      arquivo.value,
    )
  } catch (error) {
    console.error('Erro ao validar CSV do ClickUp:', error)

    const response = error as {
      data?: PreviewResult
      response?: { _data?: PreviewResult }
    }

    const data = response?.data ?? response?.response?._data

    if (data && typeof data.valid === 'boolean') {
      previa.value = data
    } else {
      erro.value = extrairMensagemErro(error)
    }
  } finally {
    validando.value = false
  }
}

async function confirmarImportacao() {
  if (!arquivo.value || !previa.value?.valid) {
    return
  }

  importando.value = true
  erro.value = ''

  try {
    resultado.value = await postFile<ConfirmResult>(
      ENDPOINTS.clickupImportConfirm,
      arquivo.value,
    )

    previa.value = null
    arquivo.value = null
  } catch (error) {
    console.error('Erro ao importar CSV do ClickUp:', error)
    erro.value = extrairMensagemErro(error)
  } finally {
    importando.value = false
  }
}
</script>

<template>
  <section
    class="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
  >
    <div>
      <div class="flex flex-wrap items-center gap-2">
        <h3 class="font-semibold text-slate-800 dark:text-slate-100">
          Importar projetos externos
        </h3>

        <span
          class="rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
        >
          ClickUp (CSV)
        </span>
      </div>

      <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Traga seus projetos e tarefas de outras plataformas para o CiViTas.
        Selecione um arquivo CSV exportado do ClickUp para começar.
      </p>
    </div>

    <div class="space-y-3">
      <label
        for="clickup-csv"
        class="block text-sm font-medium text-slate-700 dark:text-slate-300"
      >
        Arquivo CSV do ClickUp
      </label>

      <input
        id="clickup-csv"
        type="file"
        accept=".csv,text/csv"
        :disabled="validando || importando"
        class="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-slate-200"
        @change="selecionarArquivo"
      />

      <p
        v-if="arquivo"
        class="text-xs text-slate-500 dark:text-slate-400"
      >
        Arquivo selecionado: {{ arquivo.name }}
      </p>

      <p class="text-xs text-slate-500 dark:text-slate-400">
        Limite de 2 MB e 500 registros por arquivo.
      </p>

      <button
        type="button"
        :disabled="!arquivo || validando || importando"
        class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
        @click="validarArquivo"
      >
        {{ validando ? 'Validando arquivo...' : 'Validar arquivo' }}
      </button>
    </div>

    <p
      v-if="erro"
      role="alert"
      class="text-sm text-red-600 dark:text-red-400"
    >
      {{ erro }}
    </p>

    <div
      v-if="previa"
      class="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800"
    >
      <div>
        <h4 class="font-semibold text-slate-800 dark:text-slate-100">
          Prévia da importação
        </h4>

        <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Confira os dados encontrados antes de confirmar a importação.
        </p>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div class="rounded-lg bg-slate-100 p-3 dark:bg-slate-800">
          <p class="text-xl font-bold text-slate-800 dark:text-slate-100">
            {{ previa.projects_count }}
          </p>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Projetos
          </p>
        </div>

        <div class="rounded-lg bg-slate-100 p-3 dark:bg-slate-800">
          <p class="text-xl font-bold text-slate-800 dark:text-slate-100">
            {{ previa.tasks_count }}
          </p>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Tarefas
          </p>
        </div>

        <div class="rounded-lg bg-slate-100 p-3 dark:bg-slate-800">
          <p class="text-xl font-bold text-slate-800 dark:text-slate-100">
            {{ previa.subtasks_count }}
          </p>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Subtarefas
          </p>
        </div>

        <div class="rounded-lg bg-emerald-50 p-3 dark:bg-emerald-900/20">
          <p class="text-xl font-bold text-emerald-700 dark:text-emerald-300">
            {{ previa.valid_rows }}
          </p>
          <p class="text-xs text-emerald-700 dark:text-emerald-300">
            Registros válidos
          </p>
        </div>

        <div class="rounded-lg bg-red-50 p-3 dark:bg-red-900/20">
          <p class="text-xl font-bold text-red-700 dark:text-red-300">
            {{ previa.invalid_rows }}
          </p>
          <p class="text-xs text-red-700 dark:text-red-300">
            Registros inválidos
          </p>
        </div>

        <div class="rounded-lg bg-slate-100 p-3 dark:bg-slate-800">
          <p class="text-xl font-bold text-slate-800 dark:text-slate-100">
            {{ previa.total_rows }}
          </p>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Total de registros
          </p>
        </div>
      </div>

      <div
        v-if="previa.warnings?.length"
        class="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/20"
      >
        <h5 class="text-sm font-semibold text-amber-800 dark:text-amber-300">
          Avisos
        </h5>

        <ul class="list-inside list-disc space-y-1 text-xs text-amber-800 dark:text-amber-200">
          <li
            v-for="(warning, index) in previa.warnings"
            :key="index"
          >
            {{ warning }}
          </li>
        </ul>
      </div>

      <div
        v-if="previa.rows?.length"
        class="max-h-64 space-y-2 overflow-y-auto"
      >
        <h5 class="text-sm font-semibold text-red-700 dark:text-red-300">
          Problemas encontrados
        </h5>

        <div
          v-for="row in previa.rows"
          :key="row.line"
          class="rounded-lg border border-red-100 p-3 dark:border-red-900/50"
        >
          <p class="text-sm font-medium text-slate-700 dark:text-slate-200">
            Linha {{ row.line }} — {{ row.name || 'Sem nome' }}
          </p>

          <ul class="mt-2 list-inside list-disc text-xs text-red-600 dark:text-red-400">
            <li
              v-for="(message, index) in row.errors"
              :key="index"
            >
              {{ message }}
            </li>
          </ul>
        </div>
      </div>

      <div
        v-if="previa.valid"
        class="space-y-3"
      >
        <p class="text-sm text-emerald-700 dark:text-emerald-300">
          O arquivo foi validado. Nenhum problema impeditivo foi encontrado.
          Você pode confirmar a importação.
        </p>

        <button
          type="button"
          :disabled="importando || !arquivo"
          class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          @click="confirmarImportacao"
        >
          {{ importando ? 'Importando projetos e tarefas...' : 'Confirmar importação' }}
        </button>
      </div>

      <p
        v-else
        class="text-sm text-red-600 dark:text-red-400"
      >
        Existem problemas que impedem a importação. Corrija o arquivo e faça
        uma nova validação.
      </p>
    </div>

    <div
      v-if="resultado"
      class="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/20"
    >
      <h4 class="font-semibold text-emerald-800 dark:text-emerald-300">
        Importação concluída!
      </h4>

      <p class="text-sm text-emerald-700 dark:text-emerald-300">
        Os dados do ClickUp foram importados para o workspace ativo.
      </p>

      <ul class="space-y-1 text-sm text-emerald-800 dark:text-emerald-200">
        <li>Projetos criados: {{ resultado.imported_projects }}</li>
        <li>Tarefas criadas: {{ resultado.imported_tasks }}</li>
        <li>Subtarefas criadas: {{ resultado.imported_subtasks }}</li>
      </ul>

      <div
        v-if="resultado.warnings?.length"
        class="space-y-1 border-t border-emerald-200 pt-3 dark:border-emerald-900"
      >
        <p class="text-sm font-semibold">
          Avisos durante a importação:
        </p>

        <ul class="list-inside list-disc text-xs">
          <li
            v-for="(warning, index) in resultado.warnings"
            :key="index"
          >
            {{ warning }}
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>