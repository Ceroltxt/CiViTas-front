<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useApi } from "~/composables/useApi";
import { ENDPOINTS } from "~/services/endpoints";
import { useAuditLogs, useAuditLogFilters } from "~/composables/useAuditLogs";
import type { AuditLogQuery } from "~/services";

definePageMeta({ sidebarWidget: "project" });

const { downloadCsv } = useApi();

const csvModalOpen = ref(false);

const dataInicial = ref("");
const dataFinal = ref("");
const exportando = ref(false);
const erroExportacao = ref("");

const perPage = ref(10);
const currentPage = ref(1);
const view = ref<"list" | "grid">("list");

const selectedProjeto = ref("");
const searchProjeto = ref("");
const dropdownProjetoOpen = ref(false);
const selectedEquipe = ref("");
const selectedGestor = ref("");
const selectedTarefa = ref("");

const { data: filterOptions } = await useAsyncData(
  "admin-audit-log-filters",
  () => useAuditLogFilters(),
  {
    default: () => ({
      projects: [],
      teams: [],
      managers: [],
      tasks: [],
    }),
  },
);

const filtros = computed<AuditLogQuery>(() => ({
  start_date: dataInicial.value || undefined,
  end_date: dataFinal.value || undefined,
  project_id: selectedProjeto.value || undefined,
  team_id: selectedEquipe.value || undefined,
  manager_id: selectedGestor.value || undefined,
  task_id: selectedTarefa.value || undefined,
}));

const {
  data: logsData,
  pending,
  error: erroConsulta,
} = await useAsyncData(
  "admin-audit-logs",
  () => useAuditLogs(filtros.value),
  {
    watch: [filtros],
    default: () => [],
  },
);

const logs = computed(() => logsData.value ?? []);

const projetoItems = computed(() => [
  { label: "Todos", value: "" },
  ...filterOptions.value.projects.map((item) => ({
    label: item.name,
    value: item.id,
  })),
]);

const equipeItems = computed(() => [
  { label: "Todas", value: "" },
  ...filterOptions.value.teams.map((item) => ({
    label: item.name,
    value: item.id,
  })),
]);

const gestorItems = computed(() => [
  { label: "Todos", value: "" },
  ...filterOptions.value.managers.map((item) => ({
    label: item.name,
    value: item.id,
  })),
]);

const tarefaItems = computed(() => [
  { label: "Todas", value: "" },
  ...filterOptions.value.tasks.map((item) => ({
    label: item.name,
    value: item.id,
  })),
]);

const projetosFiltrados = computed(() => {
  const busca = searchProjeto.value.toLowerCase();

  return filterOptions.value.projects.filter((projeto) =>
    projeto.name.toLowerCase().includes(busca),
  );
});

const projetoSelecionado = computed(() => {
  return (
    filterOptions.value.projects.find(
      (projeto) => projeto.id === selectedProjeto.value,
    )?.name ?? ""
  );
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil(logs.value.length / Number(perPage.value))),
);

const paginatedLogs = computed(() => {
  const start = (currentPage.value - 1) * Number(perPage.value);

  return logs.value.slice(start, start + Number(perPage.value));
});

function previousPage() {
  currentPage.value = Math.max(1, currentPage.value - 1);
}

function nextPage() {
  currentPage.value = Math.min(totalPages.value, currentPage.value + 1);
}

watch(filtros, () => {
  currentPage.value = 1;
});

watch(perPage, () => {
  currentPage.value = 1;
});

function selecionarProjeto(id: string, nome = "") {
  selectedProjeto.value = id;
  searchProjeto.value = nome;
  dropdownProjetoOpen.value = false;
}

function actionClass(action: string) {
  const value = action.toLowerCase();

  if (value.includes("criad") || value.includes("nova")) {
    return "bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300";
  }

  if (value.includes("status") || value.includes("atualiz")) {
    return "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300";
  }

  if (value.includes("prazo") || value.includes("data")) {
    return "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300";
  }

  return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
}

function statusClass(status: string) {
  const value = status.toLowerCase();

  if (value.includes("conclu")) {
    return "text-emerald-600 dark:text-emerald-400";
  }

  if (value.includes("atras")) {
    return "text-rose-600 dark:text-rose-400";
  }

  if (value.includes("revis")) {
    return "text-blue-600 dark:text-blue-400";
  }

  if (value.includes("pend")) {
    return "text-amber-600 dark:text-amber-400";
  }

  return "text-slate-500 dark:text-slate-400";
}

async function exportLogs() {
  if (
    dataInicial.value &&
    dataFinal.value &&
    dataInicial.value > dataFinal.value
  ) {
    erroExportacao.value =
      "A data inicial não pode ser posterior à data final.";
    return;
  }

  exportando.value = true;
  erroExportacao.value = "";

  const query: Record<string, string> = {};

  Object.entries(filtros.value).forEach(([key, value]) => {
    if (value) {
      query[key] = value;
    }
  });

  try {
    await downloadCsv(ENDPOINTS.auditLogsExport, query);
  } catch (error) {
    console.error("Erro ao exportar os logs:", error);
    erroExportacao.value =
      "Não foi possível exportar os logs. Verifique sua conexão e autenticação.";
  } finally {
    exportando.value = false;
  }
}
</script>

<template>
  <div class="space-y-5 p-4 sm:p-6">
    <!-- Cabeçalho -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1
        class="flex items-center gap-2 font-display text-2xl font-bold text-slate-800 dark:text-slate-100"
      >
        Relatórios do Administrador
      </h1>

      <div class="flex items-center gap-3">
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-heroicons-arrow-down-tray"
          label="Exportar Logs"
          class="border border-transparent shadow-sm font-medium text-slate-700 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-200 dark:hover:border-violet-800 dark:hover:bg-violet-950/30 dark:hover:text-violet-200 cursor-pointer"
          :loading="exportando"
          :disabled="exportando"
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

        <div
          class="flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
        >
          <button
            type="button"
            class="px-2.5 py-1.5"
            :class="
              view === 'list'
                ? 'bg-orange-500 text-white'
                : 'text-slate-400 bg-white dark:bg-slate-900'
            "
            aria-label="Visualização em lista"
            @click="view = 'list'"
          >
            <UIcon name="i-heroicons-bars-3" class="size-4" />
          </button>

          <button
            type="button"
            class="px-2.5 py-1.5"
            :class="
              view === 'grid'
                ? 'bg-orange-500 text-white'
                : 'text-slate-400 bg-white dark:bg-slate-900'
            "
            aria-label="Visualização em grade"
            @click="view = 'grid'"
          >
            <UIcon name="i-heroicons-squares-2x2" class="size-4" />
          </button>
        </div>
      </div>
    </div>

    <p
      v-if="erroExportacao"
      role="alert"
      class="text-sm text-red-600 dark:text-red-400"
    >
      {{ erroExportacao }}
    </p>

    <p
      v-if="erroConsulta"
      role="alert"
      class="text-sm text-red-600 dark:text-red-400"
    >
      Não foi possível carregar os registros de auditoria.
    </p>

    <UiSectionCard class="p-0">
      <!-- Filtros -->
      <div
        class="grid grid-cols-2 gap-4 p-5 md:grid-cols-3 lg:grid-cols-6 border-b border-slate-100 dark:border-slate-900"
      >
        <!-- Projetos -->
        <div>
          <label
            class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400"
          >
            Projetos
          </label>

          <div class="relative w-full">
            <UInput
              :model-value="
                dropdownProjetoOpen
                  ? searchProjeto
                  : projetoSelecionado
              "
              placeholder="Buscar projeto..."
              icon="i-heroicons-magnifying-glass"
              class="w-full"
              @focus="
                searchProjeto = projetoSelecionado;
                dropdownProjetoOpen = true;
              "
              @update:model-value="
                (value: string) => {
                  searchProjeto = value;
                  dropdownProjetoOpen = true;
                }
              "
            />

            <div
              v-if="dropdownProjetoOpen"
              class="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900"
            >
              <ul class="max-h-60 overflow-y-auto py-1">
                <li>
                  <button
                    type="button"
                    class="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
                    @click="selecionarProjeto('')"
                  >
                    Todos
                  </button>
                </li>

                <li
                  v-for="projeto in projetosFiltrados"
                  :key="projeto.id"
                >
                  <button
                    type="button"
                    class="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
                    @click="
                      selecionarProjeto(projeto.id, projeto.name)
                    "
                  >
                    {{ projeto.name }}
                  </button>
                </li>

                <li
                  v-if="projetosFiltrados.length === 0"
                  class="px-3 py-3 text-sm text-slate-400 text-center"
                >
                  Nenhum projeto encontrado
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Equipes -->
        <div>
          <label
            class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400"
          >
            Equipes
          </label>

          <USelect
            v-model="selectedEquipe"
            :items="equipeItems"
            trailing-icon="i-heroicons-chevron-down"
            class="w-full text-slate-600 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <!-- Gestores -->
        <div>
          <label
            class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400"
          >
            Gestores
          </label>

          <USelect
            v-model="selectedGestor"
            :items="gestorItems"
            trailing-icon="i-heroicons-chevron-down"
            class="w-full text-slate-600 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <!-- Tarefas -->
        <div>
          <label
            class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400"
          >
            Tarefas
          </label>

          <USelect
            v-model="selectedTarefa"
            :items="tarefaItems"
            trailing-icon="i-heroicons-chevron-down"
            class="w-full text-slate-600 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
        </div>

        <!-- Data inicial -->
        <div>
          <label
            for="dataInicial"
            class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400"
          >
            Data inicial
          </label>

          <input
            id="dataInicial"
            v-model="dataInicial"
            type="date"
            class="w-full rounded-md border border-slate-200 bg-white p-2 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          />
        </div>

        <!-- Data final -->
        <div>
          <label
            for="dataFinal"
            class="mb-1.5 block text-sm font-semibold text-slate-500 dark:text-slate-400"
          >
            Data final
          </label>

          <input
            id="dataFinal"
            v-model="dataFinal"
            type="date"
            :min="dataInicial || undefined"
            class="w-full rounded-md border border-slate-200 bg-white p-2 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          />
        </div>
      </div>

      <!-- Tabela / Lista -->
      <div v-if="view === 'list'" class="overflow-x-auto">
        <table class="w-full border-collapse text-sm">
          <thead>
            <tr
              class="text-left text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800"
            >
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
              <td
                class="px-6 py-5 text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap"
              >
                {{ log.date }}
              </td>

              <td class="px-6 py-5 text-slate-600 dark:text-slate-300">
                {{ log.user }}
              </td>

              <td class="px-6 py-5">
                <span
                  class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                  :class="actionClass(log.action)"
                >
                  {{ log.action }}
                </span>
              </td>

              <td
                class="px-6 py-5 text-slate-600 dark:text-slate-300 max-w-xs font-medium"
              >
                {{ log.details || "—" }}
              </td>

              <td
                class="px-6 py-5 text-slate-500 dark:text-slate-400 space-y-1 text-xs font-semibold"
              >
                <div class="flex items-center gap-1.5">
                  <UIcon
                    name="i-heroicons-briefcase"
                    class="size-4 shrink-0 text-slate-400"
                  />
                  <span>{{ log.project || "—" }}</span>
                </div>

                <div class="flex items-center gap-1.5">
                  <UIcon
                    name="i-heroicons-user-group"
                    class="size-4 shrink-0 text-slate-400"
                  />
                  <span>{{ log.team || "—" }}</span>
                </div>
              </td>

              <td
                class="px-6 py-5 text-slate-500 dark:text-slate-400 space-y-1 text-xs font-semibold"
              >
                <div class="flex items-center gap-1.5">
                  <UIcon
                    name="i-heroicons-user"
                    class="size-4 shrink-0 text-slate-400"
                  />
                  <span>{{ log.manager || "—" }}</span>
                </div>

                <div class="flex items-center gap-1.5">
                  <UIcon
                    name="i-heroicons-tag"
                    class="size-4 shrink-0"
                    :class="statusClass(log.status)"
                  />
                  <span :class="statusClass(log.status)">
                    {{ log.status || "—" }}
                  </span>
                </div>
              </td>
            </tr>

            <tr v-if="!pending && paginatedLogs.length === 0">
              <td
                colspan="6"
                class="px-6 py-10 text-center text-slate-400"
              >
                Nenhum registro de auditoria encontrado.
              </td>
            </tr>

            <tr v-if="pending">
              <td
                colspan="6"
                class="px-6 py-10 text-center text-slate-400"
              >
                Carregando registros...
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Grade / Grid -->
      <div
        v-else
        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5"
      >
        <div
          v-for="log in paginatedLogs"
          :key="log.id"
          class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm hover:shadow-md transition-all"
        >
          <div
            class="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2"
          >
            <span class="text-xs font-bold text-slate-400">
              {{ log.date }}
            </span>

            <span class="text-xs font-bold text-slate-500">
              {{ log.user }}
            </span>
          </div>

          <div class="mb-3">
            <span
              class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
              :class="actionClass(log.action)"
            >
              {{ log.action }}
            </span>
          </div>

          <p
            class="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4"
          >
            {{ log.details || "—" }}
          </p>

          <div
            class="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-400">Projeto:</span>
              <span>{{ log.project || "—" }}</span>
            </div>

            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-400">Equipe:</span>
              <span>{{ log.team || "—" }}</span>
            </div>

            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-400">Gestor:</span>
              <span>{{ log.manager || "—" }}</span>
            </div>

            <div class="flex items-center justify-between gap-2 pb-2">
              <span class="text-slate-400">Status:</span>
              <span :class="statusClass(log.status)">
                {{ log.status || "—" }}
              </span>
            </div>
          </div>
        </div>

        <div
          v-if="pending"
          class="col-span-full py-10 text-center text-slate-400"
        >
          Carregando registros...
        </div>

        <div
          v-else-if="paginatedLogs.length === 0"
          class="col-span-full py-10 text-center text-slate-400"
        >
          Nenhum registro de auditoria encontrado.
        </div>
      </div>

      <!-- Paginação -->
      <div
        v-if="logs.length > 0"
        class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 dark:border-slate-800"
      >
        <span class="text-sm text-slate-500 dark:text-slate-400">
          {{ logs.length }} registro(s) encontrado(s) · Página
          {{ currentPage }} de {{ totalPages }}
        </span>

        <div class="flex items-center gap-2">
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            label="Anterior"
            icon="i-heroicons-chevron-left"
            :disabled="currentPage <= 1"
            @click="previousPage"
          />

          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            label="Próxima"
            trailing-icon="i-heroicons-chevron-right"
            :disabled="currentPage >= totalPages"
            @click="nextPage"
          />
        </div>
      </div>
    </UiSectionCard>
  </div>
</template>