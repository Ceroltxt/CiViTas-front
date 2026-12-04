<script setup lang="ts">
import { ref, computed } from "vue";

definePageMeta({ layout: "blank" });

const {
  register,
  isLoading,
  errorMessage,
  resendVerification,
  isResendingVerification,
} = useAuth();

const nome = ref("");
const email = ref("");
const senha = ref("");
const confirmarSenha = ref("");
const showPassword = ref(false);
const aceitaTermos = ref(false);

const erroLocal = ref<string | null>(null);
const cadastroConcluido = ref(false);
const emailCadastrado = ref("");
const mensagemReenvio = ref<string | null>(null);
const reenvioSucesso = ref(false);

const requisitosSenha = computed(() => ({
  maiusculaENumero: /[A-Z]/.test(senha.value) && /\d/.test(senha.value),
  caractereEspecial: /[^A-Za-z0-9]/.test(senha.value),
  minimoOitoCaracteres: senha.value.length >= 8,
  senhasCorrespondem:
    senha.value.length > 0 && senha.value === confirmarSenha.value,
}));

const senhaValida = computed(() =>
  Object.values(requisitosSenha.value).every(Boolean),
);

async function handleRegister() {
  if (
    isLoading.value ||
    cadastroConcluido.value ||
    !aceitaTermos.value ||
    !senhaValida.value ||
    !nome.value.trim() ||
    !email.value.trim()
  ) {
    return;
  }

  erroLocal.value = null;

  const emailNormalizado = email.value.trim().toLowerCase();

  const res = await register({
    nome: nome.value.trim(),
    email: emailNormalizado,
    password: senha.value,
  });

  if (res.success) {
    emailCadastrado.value = emailNormalizado;
    cadastroConcluido.value = true;

    senha.value = "";
    confirmarSenha.value = "";
    showPassword.value = false;
  } else {
    erroLocal.value =
      res.error || errorMessage.value || "Erro ao criar conta.";
  }
}

async function handleResendVerification() {
  if (
    isResendingVerification.value ||
    !cadastroConcluido.value ||
    !emailCadastrado.value
  ) {
    return;
  }

  mensagemReenvio.value = null;
  reenvioSucesso.value = false;

  const res = await resendVerification(emailCadastrado.value);

  reenvioSucesso.value = res.success;
  mensagemReenvio.value = res.message;
}

</script>

<template>
  <div
    class="flex min-h-screen bg-gradient-to-r from-purple-500 via-red-400 to-amber-400"
  >
    <!-- Lado esquerdo: ilustração (some no mobile) -->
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

    <!-- Lado direito: card de cadastro -->
    <div class="flex flex-1 items-center justify-center p-4 md:p-8">
      <div
        class="w-full max-w-sm bg-white dark:bg-slate-800 rounded-xl shadow-2xl p-8 md:p-10 space-y-6"
      >
        <img
          src="/civitas-logo-transparent.png"
          alt="Logo Civitas"
          class="w-32 mx-auto"
        />

        <div
          v-if="erroLocal"
          class="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-950/50 dark:text-red-400 rounded-lg border border-red-200 dark:border-red-900 flex items-center gap-2"
        >
          <UIcon
            name="i-heroicons-exclamation-circle"
            class="w-5 h-5 shrink-0"
          />
          <span>{{ erroLocal }}</span>
        </div>

        <div
          v-if="cadastroConcluido"
          class="space-y-5 text-center"
          role="status"
        >
          <div
            class="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950"
          >
            <UIcon
              name="i-heroicons-envelope"
              class="size-8 text-emerald-600 dark:text-emerald-400"
            />
          </div>

          <h2 class="text-xl font-bold text-slate-800 dark:text-white">
            Conta criada com sucesso!
          </h2>

          <p class="text-sm text-slate-600 dark:text-slate-300">
            Confirme seu endereço de e-mail para ativar sua conta.
            Verifique sua caixa de entrada e a pasta de spam.
          </p>

          <p
            class="break-all rounded-lg bg-slate-100 p-3 text-sm font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200"
          >
            {{ emailCadastrado }}
          </p>

          <p class="text-xs text-slate-500 dark:text-slate-400">
            O link de confirmação possui validade de 60 minutos.
            Após confirmar seu e-mail, você poderá realizar o login.
          </p>

          <div class="space-y-3">
            <p class="text-sm text-slate-600 dark:text-slate-300">
              Não recebeu o e-mail?
            </p>

            <UButton
              type="button"
              color="neutral"
              variant="outline"
              block
              icon="i-heroicons-arrow-path"
              :loading="isResendingVerification"
              :disabled="isResendingVerification"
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
              class="text-left"
            />
          </div>

          <UButton
            to="/login"
            color="primary"
            block
            icon="i-heroicons-arrow-right"
          >
            Ir para o login
          </UButton>
        </div>

        <form
          v-else
          @submit.prevent="handleRegister"
          class="space-y-4"
        >
          <UFormField label="Nome completo" name="nome">
            <UInput
              v-model="nome"
              type="text"
              required
              placeholder="Seu nome completo"
              class="w-full"
              :disabled="isLoading"
            />
          </UFormField>

          <UFormField label="E-mail" name="email">
            <UInput
              v-model="email"
              type="email"
              required
              placeholder="seuemail@email.com"
              class="w-full"
              :disabled="isLoading"
            />
          </UFormField>

          <UFormField label="Senha" name="senha">
            <UInput
              v-model="senha"
              :type="showPassword ? 'text' : 'password'"
              required
              placeholder="Digite sua senha"
              class="w-full"
              :disabled="isLoading"
            >
              <template #trailing>
                <UButton
                  color="neutral"
                  variant="ghost"
                  :icon="
                    showPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'
                  "
                  :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
                  :disabled="isLoading"
                  @click="() => { showPassword = !showPassword }"
                  type="button"
                />
              </template>
            </UInput>
          </UFormField>

          <div class="-mt-2 space-y-1 text-xs" aria-live="polite">
            <p
              class="flex items-center gap-1.5"
              :class="
                requisitosSenha.maiusculaENumero
                  ? 'text-emerald-600'
                  : 'text-slate-500 dark:text-slate-400'
              "
            >
              <span aria-hidden="true">{{
                requisitosSenha.maiusculaENumero ? "✓" : "○"
              }}</span>
              Ter no mínimo 1 maiúscula e 1 número
            </p>
            <p
              class="flex items-center gap-1.5"
              :class="
                requisitosSenha.caractereEspecial
                  ? 'text-emerald-600'
                  : 'text-slate-500 dark:text-slate-400'
              "
            >
              <span aria-hidden="true">{{
                requisitosSenha.caractereEspecial ? "✓" : "○"
              }}</span>
              Ter 1 caractere especial
            </p>
            <p
              class="flex items-center gap-1.5"
              :class="
                requisitosSenha.minimoOitoCaracteres
                  ? 'text-emerald-600'
                  : 'text-slate-500 dark:text-slate-400'
              "
            >
              <span aria-hidden="true">{{
                requisitosSenha.minimoOitoCaracteres ? "✓" : "○"
              }}</span>
              Ter no mínimo 8 caracteres
            </p>
          </div>

          <UFormField label="Confirmar senha" name="confirmarSenha">
            <UInput
              v-model="confirmarSenha"
              :type="showPassword ? 'text' : 'password'"
              required
              placeholder="Digite sua senha"
              class="w-full"
              :disabled="isLoading"
            >
              <template #trailing>
                <UButton
                  color="neutral"
                  variant="ghost"
                  :icon="
                    showPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'
                  "
                  :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
                  :disabled="isLoading"
                  @click="() => { showPassword = !showPassword }"
                  type="button"
                />
              </template>
            </UInput>
          </UFormField>

          <p
            class="-mt-2 flex items-center gap-1.5 text-xs"
            :class="
              requisitosSenha.senhasCorrespondem
                ? 'text-emerald-600'
                : 'text-slate-500 dark:text-slate-400'
            "
            aria-live="polite"
          >
            <span aria-hidden="true">{{
              requisitosSenha.senhasCorrespondem ? "✓" : "○"
            }}</span>
            Senhas correspondentes nos dois campos
          </p>

          <!-- Termos e condições -->
          <div class="flex items-start gap-3 pt-1">
            <UCheckbox
              v-model="aceitaTermos"
              name="termos"
              required
              :disabled="isLoading"
            />
            <span
              class="text-sm text-slate-600 dark:text-slate-300 leading-snug"
            >
              Li e concordo com os
              <NuxtLink
                to="/termos"
                class="text-blue-500 hover:underline font-medium"
              >
                termos e condições
              </NuxtLink>
            </span>
          </div>

          <UButton
            type="submit"
            color="primary"
            block
            class="mt-2"
            :loading="isLoading"
            :disabled="!aceitaTermos || !senhaValida || isLoading"
          >
            Criar conta
          </UButton>
        </form>

        <template v-if="!cadastroConcluido">
          <hr class="border-slate-200 dark:border-slate-600" />

          <span
            class="text-sm text-slate-600 dark:text-slate-300 text-center block"
          >
            Já tem uma conta?
            <NuxtLink
              to="/login"
              class="text-blue-500 hover:underline font-medium"
            >
              Faça seu login
            </NuxtLink>
          </span>
        </template>
      </div>
    </div>
  </div>
</template>
