<script setup lang="ts">
import { ref, computed, watch, onMounted } from "vue";

definePageMeta({ sidebarWidget: "project" });

const user = useCurrentUser();
const auth = useAuth();
const {
  isUpdatingAvatar,
  avatarError,
  avatarSuccess,
  uploadAvatar,
  removeAvatar,
} = useProfileAvatar();

const avatarInput = ref<HTMLInputElement | null>(null);

async function handleAvatarChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';

  if (file) {
    await uploadAvatar(file);
  }
}
const name = computed(() => user.name);
const {
  firstName,
  lastName,
  profileError,
  profileSuccess,
  isSavingProfile,
  hasNameChanges,
  saveProfileName,
} = useProfileName();
const email = computed(() => auth.user.value?.email ?? '');
const role = computed(() => user.role);

const notifications = ref(true);
const weeklyDigest = ref(false);
const colorMode = useColorMode();

const fontSize = useCookie("civitas-font-size", {
  default: () => "100%",
});

const highContrast = inject<Ref<boolean>>("civitas-high-contrast")!;
const underlineText = inject<Ref<boolean>>("civitas-underline-text")!;
const highlightBorders = inject<Ref<boolean>>("civitas-highlight-borders")!;

watch(
  fontSize,
  (value) => {
    if (import.meta.client) {
      document.documentElement.style.fontSize = value;
    }
  },
  { immediate: true },
);



const isDark = computed({
  get: () => colorMode.value === "dark",
  set: (value) => (colorMode.preference = value ? "dark" : "light"),
});

async function saveChanges() {
  await saveProfileName();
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
        :loading="isSavingProfile"
        :disabled="isSavingProfile || !hasNameChanges"
        @click="saveChanges"
      />
    </div>

    <!-- Dados do Perfil -->
    <UiSectionCard title="Dados do Perfil">
      <div class="space-y-6">
        <div class="flex items-center gap-4">
          <UAvatar :src="user.avatar" :alt="name" size="xl" class="size-16" />
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <UButton
                color="secondary"
                variant="outline"
                icon="i-heroicons-camera"
                label="Alterar foto"
                :loading="isUpdatingAvatar"
                :disabled="isUpdatingAvatar"
                @click="avatarInput?.click()"
                class="border border-transparent shadow-sm font-medium text-violet-700 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-200 dark:hover:border-violet-800 dark:hover:bg-violet-950/30 dark:hover:text-violet-200"
              />
              <input
                ref="avatarInput"
                type="file"
                accept="image/jpeg,image/png,image/gif"
                class="hidden"
                @change="handleAvatarChange"
              />

              <UButton
                v-if="user.avatar"
                color="error"
                variant="outline"
                icon="i-heroicons-trash"
                label="Remover foto"
                :disabled="isUpdatingAvatar"
                @click="removeAvatar()"
              />
            </div>

            <p
              v-if="avatarError"
              role="alert"
              class="text-sm text-red-600 dark:text-red-400"
            >
              {{ avatarError }}
            </p>

            <p
              v-if="avatarSuccess"
              role="status"
              class="text-sm text-green-600 dark:text-green-400"
            >
              {{ avatarSuccess }}
            </p>
            <p class="text-xs text-slate-400">
              JPG, GIF ou PNG. Máximo de 2MB.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <UFormField label="Nome" required class="min-w-0">
            <UInput
              v-model="firstName"
              :maxlength="100"
              :disabled="isSavingProfile"
              icon="i-heroicons-user"
              autocomplete="given-name"
              class="w-full bg-white dark:bg-slate-900"
            />
          </UFormField>

          <UFormField label="E-mail" class="min-w-0">
            <UInput
              disabled
              type="email"
              :model-value="email"
              icon="i-heroicons-envelope"
              class="w-full bg-white dark:bg-slate-900"
            />
          </UFormField>

          <UFormField label="Sobrenome" class="min-w-0">
            <UInput
              v-model="lastName"
              :maxlength="100"
              :disabled="isSavingProfile"
              icon="i-heroicons-user"
              autocomplete="family-name"
              class="w-full bg-white dark:bg-slate-900"
            />
          </UFormField>

          <UFormField label="Cargo" class="min-w-0">
            <UInput
              disabled
              :model-value="role"
              icon="i-heroicons-briefcase"
              class="w-full bg-white dark:bg-slate-900"
            />
          </UFormField>

          <p
            v-if="profileError"
            role="alert"
            class="text-sm text-red-600 dark:text-red-400 md:col-span-2"
          >
            {{ profileError }}
          </p>

          <p
            v-if="profileSuccess"
            role="status"
            class="text-sm text-green-600 dark:text-green-400 md:col-span-2"
          >
            {{ profileSuccess }}
          </p>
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

          <USwitch v-model="highContrast" aria-label="Alto contraste" />
        </div>

        <!-- Texto sublinhado -->
        <div class="flex items-center justify-between gap-4 py-4">
          <div>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Texto sublinhado
            </p>
            <p class="text-xs text-slate-400">
              Destaca os textos com uma linha abaixo das palavras
            </p>
          </div>
          <USwitch v-model="underlineText" aria-label="Texto sublinhado" />
        </div>

        <!-- Bordas destacadas -->
        <div class="flex items-center justify-between gap-4 py-4">
          <div>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Bordas destacadas
            </p>
            <p class="text-xs text-slate-400">
              Facilita a identifica&ccedil;&atilde;o de caixas, campos e bot&otilde;es
            </p>
          </div>
          <USwitch v-model="highlightBorders" aria-label="Bordas destacadas" />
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
            Atualize sua senha de acesso
          </p>
        </div>
        <ProfilePassword />
      </div>
    </UiSectionCard>
  </div>
</template>
