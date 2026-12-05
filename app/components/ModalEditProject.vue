<script setup lang="ts">
import { reactive, watch, ref, computed } from 'vue'
import type { ProjectProgress } from '~/types'
import { updateProjectInSupabase } from '~/composables/useUserProjects'
import { fetchGestoresFromSupabase } from '~/composables/useTeamsData'

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ updated: [] }>()

const props = defineProps<{
  project: ProjectProgress | null
}>()

const auth = useAuth()
const workspace = useWorkspace()
const toast = useToast()

const isAdmin = computed(() => workspace.activeRole.value === 'admin')
const isLoading = ref(false)
const isLoadingGestores = ref(false)
const errorMessage = ref<string | null>(null)

const gestoresOptions = ref<{
  id: string
  name: string
  role: string
}[]>([])

const state = reactive({
  nome: '',
  descricao: '',
  meta: '',
  prioridade: 'media',
  gestor: '',
  prazo: '',
})

const originalGestor = ref('')
const originalPrazo = ref('')

function toDateInput(value?: string | null): string {
  if (!value) return ''

  const br = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)

  if (br) {
    return `${br[3]}-${br[2]}-${br[1]}`
  }

  const iso = value.match(/^\d{4}-\d{2}-\d{2}/)

  return iso ? iso[0] : ''
}
let requestVersion = 0

watch(
  [open, () => props.project, workspace.activeWorkspaceId, auth.sessionVersion],
  async ([isOpen, project]) => {
    const version = ++requestVersion

    gestoresOptions.value = []
    errorMessage.value = null
    isLoadingGestores.value = false

    if (!isOpen || !project) return

    state.nome = project.name || ''
    state.descricao = project.description || ''
    state.meta = project.meta || ''
    state.prioridade = project.prioridade || 'media'
    state.gestor = project.gestor?.id
      ? String(project.gestor.id)
      : ''

    originalGestor.value = state.gestor
    state.prazo = toDateInput(project.data_previsao_fim)
    originalPrazo.value = state.prazo

    if (!isAdmin.value) return

    isLoadingGestores.value = true

    try {
      const list = await fetchGestoresFromSupabase()

      if (version !== requestVersion) return

      gestoresOptions.value = list.map(item => ({
        id: String(item.id),
        name: item.name,
        role: item.role || 'Gestor',
      }))

      if (
        project.gestor &&
        !gestoresOptions.value.some(
          item => item.id === String(project.gestor?.id),
        )
      ) {
        gestoresOptions.value.unshift({
          id: String(project.gestor.id),
          name: project.gestor.name,
          role: 'Responsável atual',
        })
      }
    } catch {
      if (version === requestVersion) {
        errorMessage.value = 'Não foi possível carregar os gestores.'
      }
    } finally {
      if (version === requestVersion) {
        isLoadingGestores.value = false
      }
    }
  },
  { immediate: true },
)

async function handleSubmit() {
  if (isLoading.value || isLoadingGestores.value) return
  if (!props.project) return

  if (!state.nome.trim()) {
    errorMessage.value = 'O nome do projeto é obrigatório.'
    return
  }

  const workspaceId = workspace.activeWorkspaceId.value
  const sessionVersion = auth.sessionVersion.value
  const projectId = props.project.id

  if (!workspaceId) return

  const payload: {
    nome: string
    descricao: string
    meta: string | null
    prioridade: string
    gestores?: number[]
    data_previsao_fim?: string | null
  } = {
    nome: state.nome.trim(),
    descricao: state.descricao.trim(),
    meta: state.meta.trim() || null,
    prioridade: state.prioridade,
  }

  if (isAdmin.value && state.prazo !== originalPrazo.value) {
    payload.data_previsao_fim = state.prazo || null
  }

  if (isAdmin.value && state.gestor !== originalGestor.value) {
    if (
      state.gestor &&
      !gestoresOptions.value.some(item => item.id === state.gestor)
    ) {
      errorMessage.value = 'Selecione um gestor válido.'
      return
    }

    payload.gestores = state.gestor
      ? [Number(state.gestor)]
      : []
  }

  isLoading.value = true
  errorMessage.value = null

  try {
    const success = await updateProjectInSupabase(projectId, payload)

    if (
      workspaceId !== workspace.activeWorkspaceId.value ||
      sessionVersion !== auth.sessionVersion.value
    ) return

    if (!success) {
      errorMessage.value = 'Erro ao atualizar o projeto. Tente novamente.'
      return
    }

    toast.add({
      title: 'Projeto atualizado!',
      description: `O projeto "${state.nome}" foi atualizado com sucesso.`,
      color: 'success',
      icon: 'i-heroicons-check-circle',
    })

    emit('updated')
    open.value = false
  } catch {
    errorMessage.value = 'Não foi possível atualizar o projeto.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :dismissible="!isLoading"
    :ui="{ content: 'max-w-lg' }"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <span class="grid size-10 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/10">
          <UIcon name="i-heroicons-pencil-square" class="size-5" />
        </span>
        <div>
          <h3 class="text-lg font-bold text-slate-800 dark:text-slate-100">
            Editar Projeto
          </h3>
          <p class="text-sm text-slate-500">
            Atualize as informações do projeto.
          </p>
        </div>
      </div>
    </template>

    <template #body>
      <div class="space-y-4">
        <div
          v-if="errorMessage"
          class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
        >
          {{ errorMessage }}
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
            Nome do Projeto <span class="text-red-500">*</span>
          </label>
          <UInput
            v-model="state.nome"
            placeholder="Nome do projeto"
            class="w-full"
            :maxlength="200"
            :disabled="isLoading"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
            Descrição
          </label>
          <UTextarea
            v-model="state.descricao"
            placeholder="Descrição do projeto"
            class="w-full"
            :rows="3"
            :maxlength="2000"
            :disabled="isLoading"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
            Meta do projeto (opcional)
          </label>

          <UTextarea
            v-model="state.meta"
            placeholder="Qual resultado este projeto pretende alcançar?"
            class="w-full"
            :rows="3"
            :maxlength="500"
            :disabled="isLoading"
          />

          <p class="mt-1 text-right text-xs text-slate-400">
            {{ state.meta.length }}/500 caracteres
          </p>
        </div>

        <div v-if="isAdmin">
          <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
            Prazo do projeto (opcional)
          </label>

          <div class="flex items-center gap-2">
            <UInput
              v-model="state.prazo"
              type="date"
              class="flex-1"
              :disabled="isLoading"
            />

            <UButton
              v-if="state.prazo"
              color="neutral"
              variant="outline"
              icon="i-heroicons-x-mark"
              label="Remover"
              :disabled="isLoading"
              @click="() => { state.prazo = '' }"
            />
          </div>

          <p class="mt-1 text-xs text-slate-400">
            Deixe vazio caso o projeto ainda não tenha prazo definido.
          </p>
        </div>

        <div v-if="isAdmin">
          <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
            Gestor Responsável
          </label>

          <select
            v-model="state.gestor"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
            :disabled="isLoading || isLoadingGestores"
          >
            <option value="">
              Sem gestor (definir depois)
            </option>

            <option
              v-for="gestor in gestoresOptions"
              :key="gestor.id"
              :value="gestor.id"
            >
              {{ gestor.name }} — {{ gestor.role }}
            </option>
          </select>

          <p v-if="isLoadingGestores" class="mt-1 text-xs text-slate-400">
            Carregando gestores...
          </p>

          <p v-else class="mt-1 text-xs text-slate-400">
            A atribuição de um gestor é opcional.
          </p>
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
            Prioridade
          </label>

          <select
            v-model="state.prioridade"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
            :disabled="isLoading"
          >
            <option value="baixa">Baixa</option>
            <option value="media">Média</option>
            <option value="alta">Alta</option>
          </select>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="flex justify-end gap-3">
        <UButton
          color="neutral"
          variant="outline"
          label="Cancelar"
          :disabled="isLoading"
          @click="() => { open = false }"
        />

        <UButton
          color="primary"
          label="Salvar Alterações"
          :loading="isLoading"
          :disabled="isLoading || isLoadingGestores"
          class="bg-violet-600 hover:bg-violet-700 text-white"
          @click="handleSubmit"
        />
      </div>
    </template>
  </UModal>
</template>