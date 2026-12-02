<script setup lang="ts">
import { ref, computed, watch, onMounted } from "vue";

definePageMeta({ sidebarWidget: "project" });

const user = useCurrentUser();
const name = ref("Costa Neves");
const email = ref("gestor@civitas.com");
const role = ref("Gestor");

const notifications = ref(true);
const weeklyDigest = ref(false);
const colorMode = useColorMode();

const fontSize = useCookie("civitas-font-size", {
  default: () => "100%        <div class="h-6 w-px bg-slate-200 dark:bg-slate-800" />",
});

const highContrast = useCookie("civitas-high-contrast", {
  default: () => false,
});

watch(
  fontSize,
  (value) => {
    if (import.meta.client) {
      document.documentElement.style.fontSize = value;
    }
  },
  { immediate: true },
);

// Aplicar alto contraste globalmente
watch(
  highContrast,
  (value) => {
    if (import.meta.client) {
      document.documentElement.classList.toggle("high-contrast", value);
    }
  },
  { immediate: true },
);

const isDark = computed({
  get: () => colorMode.value === "dark",
  set: (value) => (colorMode.preference = value ? "dark" : "light"),
});

function saveChanges() {
  alert("Alterações salvas com sucesso!");
}

function changePassword() {
  alert("Funcionalidade de alterar senha em breve!");
}
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <!-- Cabeçalho -->
    <div
      class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4"
    >
      <div>
        <h1
          class="font-display text-2xl font-bold text-slate-800 dark:text-slate-100"
        >
          Configurações e Perfil
        </h1>
        <p class="text-sm text-slate-400">
          Gerencie sua conta e preferências do sistema
        </p>
      </div>
      <UButton
        color="primary"
        variant="outline"
        icon="i-heroicons-check-badge"
        label="Salvar Alterações"
        class="border border-transparent shadow-sm text-slate-700 transition-colors hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 dark:text-slate-200 dark:hover:border-orange-800 dark:hover:bg-orange-950/30 dark:hover:text-orange-200 font-semibold flex items-center gap-1.5 px-4 py-2 rounded-lg"
        @click="saveChanges"
      />
    </div>

    <!-- Dados do Perfil -->
    <UiSectionCard title="Dados do Perfil">
      <div class="space-y-6">
        <div class="flex items-center gap-4">
          <UAvatar :src="user.avatar" :alt="name" size="xl" class="size-16" />
          <div class="space-y-1">
            <UButton
              color="secondary"
              variant="outline"
              icon="i-heroicons-camera"
              label="Alterar foto"
              class="border border-transparent shadow-sm font-medium text-violet-700 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-200 dark:hover:border-violet-800 dark:hover:bg-violet-950/30 dark:hover:text-violet-200"
            />
            <p class="text-xs text-slate-400">
              JPG, GIF ou PNG. Máximo de 2MB.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-4">
            <UInput
              disabled
              v-model="name"
              icon="i-heroicons-user"
              class="w-full bg-white dark:bg-slate-900"
            />
            <UInput
              disabled
              v-model="role"
              icon="i-heroicons-briefcase"
              class="w-full bg-white dark:bg-slate-900"
            />
          </div>
          <div class="space-y-4">
            <UInput
              disabled
              v-model="email"
              icon="i-heroicons-envelope"
              class="w-full bg-white dark:bg-slate-900"
            />
          </div>
        </div>
      </div>
    </UiSectionCard>

    <!-- Preferências -->
    <UiSectionCard title="Preferências">
      <div class="divide-y divide-slate-100 dark:divide-slate-800">
        <div class="flex items-center justify-between py-4">
          <div>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Modo escuro
            </p>
            <p class="text-xs text-slate-400">
              Alterna o tema da interface para cores escuras
            </p>
          </div>
          <USwitch v-model="isDark" />
        </div>
        <div class="flex items-center justify-between py-4">
          <div>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Notificações
            </p>
            <p class="text-xs text-slate-400">
              Receber alertas de tarefas, mensagens e prazos no sistema
            </p>
          </div>
          <USwitch v-model="notifications" />
        </div>

        <!-- Tamanho do texto -->
        <div class="flex flex-wrap items-center justify-between gap-4 py-4">
          <div>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Tamanho do texto
            </p>
            <p class="text-xs text-slate-400">
              Ajuste o tamanho dos textos em todo o sistema
            </p>
          </div>

          <USelect
            v-model="fontSize"
            :items="['100%', '112.5%', '125%']"
            class="w-36"
          />
        </div>

        <!-- Alto contraste -->
        <div class="flex items-center justify-between gap-4 py-4">
          <div>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Alto contraste
            </p>
            <p class="text-xs text-slate-400">
              Aumenta o contraste entre textos e elementos da interface
            </p>
          </div>

          <USwitch v-model="highContrast" />
        </div>

        <!--<div class="flex items-center justify-between py-4">
          <div>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">Resumo semanal por e-mail</p>
            <p class="text-xs text-slate-400">Receba um relatório com as atividades e progresso da sua equipe toda sexta-feira</p>
          </div>
          <USwitch v-model="weeklyDigest" />
        </div>-->
      </div>
    </UiSectionCard>

    <!-- Segurança -->
    <UiSectionCard title="Segurança">
      <div class="flex items-center justify-between py-2">
        <div>
          <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Senha de Acesso
          </p>
          <p class="text-xs text-slate-400">
            A última alteração foi feita há 3 meses
          </p>
        </div>
        <UButton
          variant="outline"
          icon="i-heroicons-key"
          label="Alterar Senha"
          class="border border-transparent shadow-sm font-medium text-slate-700 transition-colors hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 dark:text-slate-200 dark:hover:border-orange-800 dark:hover:bg-orange-950/30 dark:hover:text-orange-200"
          @click="changePassword"
        />
      </div>
    </UiSectionCard>
  </div>
</template>
