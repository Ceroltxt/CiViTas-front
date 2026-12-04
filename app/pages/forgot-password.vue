
<script setup lang="ts">
import { ref, watch } from "vue";

definePageMeta({ layout: "blank" });

const {
    forgotPassword,
    isRequestingPasswordReset,
} = useAuth();

const email = ref("");
const mensagem = ref<string | null>(null);
const solicitacaoConcluida = ref(false);

watch(email, () => {
    mensagem.value = null;
    solicitacaoConcluida.value = false;
});

async function handleForgotPassword() {
    if (
        isRequestingPasswordReset.value ||
        !email.value.trim()
    ) {
        return;
    }

    mensagem.value = null;
    solicitacaoConcluida.value = false;

    const result = await forgotPassword(
        email.value.trim().toLowerCase()
    );

    solicitacaoConcluida.value = result.success;
    mensagem.value = result.message;
}
</script>

<template>
    <div
        class="flex min-h-screen bg-linear-to-r from-purple-600/95 via-red-400/95 to-amber-400/95"
    >
    <div
        class="hidden md:flex flex-1 items-center justify-center p-8 lg:p-16"
    >
        <img
            src="/equipe-icon.png"
            alt=""
            class="absolute w-2/3 max-w-md pointer-events-none select-none"
        />
    </div>

    <div class="flex flex-1 items-center justify-center p-4 md:p-8">
        <div
            class="w-full max-w-sm bg-white dark:bg-slate-800 rounded-xl shadow-2xl p-8 md:p-10 space-y-6"
        >
        <img
            src="/civitas-logo-transparent.png"
            alt="Logo CiViTas"
            class="w-32 mx-auto"
        />

        <div class="space-y-2 text-center">
            <h1 class="text-xl font-semibold text-slate-800 dark:text-white">
            Recuperar senha
            </h1>

            <p class="text-sm text-slate-600 dark:text-slate-300">
            Informe o e-mail da sua conta para solicitar
            um link de redefinição de senha.
            </p>
        </div>

        <UAlert
            v-if="mensagem"
            :title="
            solicitacaoConcluida
                ? 'Solicitação recebida'
                : 'Não foi possível continuar'
            "
            :description="mensagem"
            :color="solicitacaoConcluida ? 'success' : 'error'"
            :icon="
            solicitacaoConcluida
                ? 'i-heroicons-envelope'
                : 'i-heroicons-exclamation-circle'
            "
            variant="soft"
            class="text-xs"
        />

        <div
            v-if="solicitacaoConcluida"
            class="space-y-2 text-xs text-slate-600 dark:text-slate-300"
        >
            <p>
            Verifique sua caixa de entrada e a pasta de spam.
            </p>

            <p>
                O link de recuperação possui validade de 60 minutos.
            </p>
        </div>

        <form
            @submit.prevent="handleForgotPassword"
            class="space-y-4"
        >
            <UFormField label="E-mail" name="email">
                <UInput
                    v-model="email"
                    type="email"
                    autocomplete="email"
                    required
                    placeholder="seuemail@email.com"
                    class="w-full"
                    :disabled="isRequestingPasswordReset"
                />
            </UFormField>

            <UButton
                type="submit"
                color="primary"
                block
                :loading="isRequestingPasswordReset"
                :disabled="
                    isRequestingPasswordReset || !email.trim()
                "
            >
            {{
                solicitacaoConcluida
                    ? "Solicitar novo link"
                    : "Enviar link de recuperação"
            }}
            </UButton>
        </form>

        <hr class="border-slate-200 dark:border-slate-600" />

        <UButton
            to="/login"
            block
            variant="outline"
            color="neutral"
            icon="i-heroicons-arrow-left"
            :disabled="isRequestingPasswordReset"
        >
            Voltar ao login
        </UButton>
        </div>
    </div>
    </div>
</template>