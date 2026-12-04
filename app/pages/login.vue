<script setup lang="ts">
import { ref, watch, onMounted } from "vue";

definePageMeta({ layout: "blank" });

const route = useRoute();

const emailConfirmado = ref(
  route.query.verified === "1"
);

onMounted(async () => {
  if (route.query.verified === "1") {
    const query = { ...route.query };

    delete query.verified;

    await navigateTo(
      { path: "/login", query },
      { replace: true }
    );
  }
});

const email = ref("");
const password = ref("");
const showPassword = ref(false);

const emailNaoConfirmado = ref(false);
const emailPendente = ref("");
const mensagemReenvio = ref<string | null>(null);
const reenvioSucesso = ref(false);

const auth = useAuth();

const {
  login,
  isLoading,
  errorMessage,
  resendVerification,
  isResendingVerification,
} = auth;

errorMessage.value = null;

function limparEstadoVerificacao() {
  emailNaoConfirmado.value = false;
  emailPendente.value = "";
  mensagemReenvio.value = null;
  reenvioSucesso.value = false;
}

watch(email, () => {
  limparEstadoVerificacao();
  errorMessage.value = null;
});

async function handleLogin() {
  if (
    isLoading.value ||
    isResendingVerification.value ||
    !email.value.trim() ||
    !password.value
  ) {
    return;
  }

  limparEstadoVerificacao();
  emailConfirmado.value = false;

  const emailNormalizado = email.value.trim().toLowerCase();

  const result = await login(
    emailNormalizado,
    password.value
  );

  if (result.success && result.targetRoute) {
    password.value = "";
    showPassword.value = false;

    await navigateTo(result.targetRoute);
    return;
  }

  if (result.code === "EMAIL_NOT_VERIFIED") {
    emailNaoConfirmado.value = true;
    emailPendente.value = emailNormalizado;
    password.value = "";
    showPassword.value = false;
  }
}

async function handleResendVerification() {
  if (
    isLoading.value ||
    isResendingVerification.value ||
    !emailNaoConfirmado.value ||
    !emailPendente.value
  ) {
    return;
  }

  mensagemReenvio.value = null;
  reenvioSucesso.value = false;

  const result = await resendVerification(
    emailPendente.value
  );

  reenvioSucesso.value = result.success;
  mensagemReenvio.value = result.message;
}
</script>

<template>
  <div
    class="flex min-h-screen bg-linear-to-r from-purple-600/95 via-red-400/95 to-amber-400/95"
  >
    <!-- ilustração -->
    <div class="hidden md:flex flex-1 items-center justify-center p-8 lg:p-16">
      <!-- imagem da logo no fundo -->
      <img
        src="/civitas-icon.png"
        class="absolute w-2/3 max-w-md opacity-36 pointer-events-none select-none bottom-0"
      />
      <!-- ilustração na frente -->
      <img
        src="/equipe-icon.png"
        alt="Ilustração de equipe"
        class="relative z-10 w-full max-w-xs lg:max-w-sm xl:max-w-md h-auto object-contain"
      />
    </div>

    <!-- card de login -->
    <div class="flex flex-1 items-center justify-center p-4 md:p-8">
      <div
        class="w-full max-w-sm bg-white dark:bg-slate-800 rounded-xl shadow-2xl p-8 md:p-10 space-y-6"
      >
        <img
          src="/civitas-logo-transparent.png"
          alt="Logo Civitas"
          class="w-32 mx-auto"
        />

        <form @submit.prevent="handleLogin" class="space-y-4">
          <UAlert
            v-if="emailConfirmado"
            title="E-mail confirmado!"
            description="Seu e-mail foi confirmado com sucesso. Agora você pode acessar sua conta."
            color="success"
            variant="soft"
            icon="i-heroicons-check-circle"
            class="text-xs"
          />
          <!-- Alerta de Erro -->
          <UAlert
            v-if="errorMessage"
            :title="
              emailNaoConfirmado
                ? 'Confirmação de e-mail pendente'
                : 'Falha no acesso'
            "
            :description="errorMessage"
            :color="emailNaoConfirmado ? 'warning' : 'error'"
            variant="soft"
            :icon="
              emailNaoConfirmado
                ? 'i-heroicons-envelope'
                : 'i-heroicons-shield-exclamation'
            "
            class="text-xs"
          />

          <div v-if="emailNaoConfirmado" class="space-y-3">
            <p class="text-xs text-slate-600 dark:text-slate-300">
              Verifique sua caixa de entrada e a pasta de spam.
              Caso não tenha recebido o link, solicite um novo.
            </p>

            <UButton
              type="button"
              color="neutral"
              variant="outline"
              block
              icon="i-heroicons-arrow-path"
              :loading="isResendingVerification"
              :disabled="isResendingVerification || isLoading"
              @click="handleResendVerification"
            >
              Reenviar e-mail de confirmação
            </UButton>

            <UAlert
              v-if="mensagemReenvio"
              :color="reenvioSucesso ? 'success' : 'error'"
              :icon="
                reenvioSucesso
                  ? 'i-heroicons-check-circle'
                  : 'i-heroicons-exclamation-circle'
              "
              :description="mensagemReenvio"
              variant="soft"
              class="text-xs"
            />
          </div>

          <UFormField label="E-mail" name="email">
            <UInput
              v-model="email"
              type="email"
              required
              placeholder="seuemail@email.com"
              class="w-full"
              :disabled="isLoading || isResendingVerification"
            />
          </UFormField>

          <UFormField label="Senha" name="password">
            <template #hint>
              <NuxtLink
                to="/forgot-password"
                class="text-xs text-blue-500 hover:underline"
              >
                Esqueceu sua senha?
              </NuxtLink> 
            </template>

            <UInput
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              required
              placeholder="Digite sua senha"
              class="w-full"
              :disabled="isLoading || isResendingVerification"
            >
              <template #trailing>
                <UButton
                  color="neutral"
                  variant="ghost"
                  :icon="
                    showPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'
                  "
                  :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
                  :disabled="isLoading || isResendingVerification"
                  @click="() => { showPassword = !showPassword }"
                  type="button"
                />
              </template>
            </UInput>
          </UFormField>

          <UButton
            type="submit"
            color="primary"
            block
            class="mt-2"
            :loading="isLoading"
            :disabled="isLoading || isResendingVerification"
          >
            Entrar
          </UButton>
        </form>

        <hr class="border-slate-200 dark:border-slate-600" />

        <UButton
          block
          variant="outline"
          color="neutral"
          icon="i-lucide-user-plus"
          @click="() => { navigateTo('/cadastro') } "
        >
          Não tenho conta
        </UButton>
      </div>
    </div>
  </div>
</template>
