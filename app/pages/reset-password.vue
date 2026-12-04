<script setup lang="ts">
import { ref, computed } from "vue";

definePageMeta({ layout: "blank" });

useHead({
  meta: [
    {
      name: "referrer",
      content: "no-referrer",
    },
  ],
});

const route = useRoute();

const {
  resetPassword,
  isResettingPassword,
} = useAuth();

const email = ref(
  typeof route.query.email === "string"
    ? route.query.email.trim().toLowerCase()
    : ""
);

const token = ref(
  typeof route.query.token === "string"
    ? route.query.token.trim()
    : ""
);

const senha = ref("");
const confirmarSenha = ref("");
const showPassword = ref(false);

const mensagem = ref<string | null>(null);
const redefinicaoConcluida = ref(false);
const linkRejeitado = ref(false);

const linkValido = computed(() =>
  Boolean(email.value) &&
  /^[A-Za-z0-9]{64}$/.test(token.value) &&
  !linkRejeitado.value
);

const requisitosSenha = computed(() => ({
  maiusculaENumero:
    /[A-Z]/.test(senha.value) && /\d/.test(senha.value),

  caractereEspecial:
    /[^A-Za-z0-9]/.test(senha.value),

  minimoOitoCaracteres:
    senha.value.length >= 8,

  senhasCorrespondem:
    senha.value.length > 0 &&
    senha.value === confirmarSenha.value,
}));

const senhaValida = computed(() =>
  Object.values(requisitosSenha.value).every(Boolean)
);

async function handleResetPassword() {
  if (
    isResettingPassword.value ||
    redefinicaoConcluida.value ||
    !linkValido.value ||
    !senhaValida.value
  ) {
    return;
  }

  mensagem.value = null;

  const result = await resetPassword({
    email: email.value,
    token: token.value,
    password: senha.value,
    password_confirmation: confirmarSenha.value,
  });

  mensagem.value = result.message;

  if (result.success) {
    redefinicaoConcluida.value = true;

    senha.value = "";
    confirmarSenha.value = "";
    token.value = "";
    showPassword.value = false;

    await navigateTo(
      { path: "/reset-password", query: {} },
      { replace: true }
    );

    return;
  }

  if (result.code === "INVALID_RESET_LINK") {
    linkRejeitado.value = true;
    senha.value = "";
    confirmarSenha.value = "";
    showPassword.value = false;
  }
}
</script>

<template>
  <div
    class="flex min-h-screen bg-linear-to-r from-purple-600/95 via-red-400/95 to-amber-400/95"
  >
    <div class="hidden md:flex flex-1 items-center justify-center p-8 lg:p-16">
      <!-- imagem da logo no fundo -->
      <img
        src="/equipe-icon.png"
        class="absolute w-2/3 max-w-md pointer-events-none select-none"
      />
    </div>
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
          v-if="redefinicaoConcluida"
          class="space-y-4"
        >
          <UAlert
            title="Senha redefinida com sucesso!"
            :description="mensagem || ''"
            color="success"
            variant="soft"
            icon="i-heroicons-check-circle"
            class="text-xs"
          />

          <UButton
            to="/login"
            color="primary"
            block
            icon="i-heroicons-arrow-right"
          >
            Ir para o login
          </UButton>
        </div>

        <div
          v-else-if="!linkValido"
          class="space-y-4"
        >
          <UAlert
            title="Link de recuperação inválido"
            :description="
              mensagem ||
              'O link está incompleto ou não é mais válido. Solicite um novo link de recuperação.'
            "
            color="warning"
            variant="soft"
            icon="i-heroicons-exclamation-triangle"
            class="text-xs"
          />

          <UButton
            to="/forgot-password"
            color="primary"
            block
          >
            Solicitar novo link
          </UButton>
        </div>

        <form
          v-else
          @submit.prevent="handleResetPassword"
          class="space-y-4"
        >
          <UAlert
            v-if="mensagem"
            title="Não foi possível redefinir a senha"
            :description="mensagem"
            color="error"
            variant="soft"
            icon="i-heroicons-exclamation-circle"
            class="text-xs"
          />

          <UFormField label="E-mail da conta" name="email">
            <UInput
              :model-value="email"
              type="email"
              readonly
              class="w-full"
              color="primary"
              :disabled="isResettingPassword"
            />
          </UFormField>

          <UFormField label="Redefinir senha" name="senha">
            <UInput
              v-model="senha"
              :type="showPassword ? 'text' : 'password'"
              required
              placeholder="Digite sua nova senha"
              class="w-full"
              :disabled="isResettingPassword"
              autocomplete="new-password"
            >
              <template #trailing>
                <UButton
                  color="neutral"
                  variant="ghost"
                  :icon="
                    showPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'
                  "
                  :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
                  :disabled="isResettingPassword"
                  @click="() => {showPassword = !showPassword}"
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
              :disabled="isResettingPassword"
              autocomplete="new-password"
            >
              <template #trailing>
                <UButton
                  color="neutral"
                  variant="ghost"
                  :icon="
                    showPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'
                  "
                  :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
                  :disabled="isResettingPassword"
                  @click="() => {showPassword = !showPassword}"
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

          <UButton
            type="submit"
            color="primary"
            block
            class="mt-2"
            :loading="isResettingPassword"
            :disabled="
              isResettingPassword ||
              !senhaValida ||
              !linkValido
            "
          >
            Redefinir sua senha
          </UButton>
        </form>
        <template v-if="!redefinicaoConcluida">
          <hr class="border-slate-200 dark:border-slate-600" />

          <UButton
            to="/login"
            block
            variant="outline"
            color="neutral"
            icon="i-heroicons-arrow-left"
            :disabled="isResettingPassword"
          >
            Voltar ao login
          </UButton>
        </template>
      </div>
    </div>
  </div>
</template>
