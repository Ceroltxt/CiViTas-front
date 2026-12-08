<script setup lang="ts">
const {
  isPasswordOpen,
  isSavingPassword,
  currentPassword,
  newPassword,
  confirmPassword,
  passwordError,
  passwordSuccess,
  openPasswordModal,
  savePassword,
} = useProfilePassword()
</script>

<template>
  <div class="space-y-3">
    <UButton
      variant="outline"
      icon="i-heroicons-key"
      label="Alterar Senha"
      class="border border-transparent shadow-sm font-medium text-slate-700 transition-colors hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 dark:text-slate-200 dark:hover:border-orange-800 dark:hover:bg-orange-950/30 dark:hover:text-orange-200"
      @click="openPasswordModal"
    />

    <UAlert
      v-if="passwordSuccess"
      color="success"
      variant="soft"
      icon="i-lucide-circle-check"
      :description="passwordSuccess"
      role="status"
    />

    <UModal
      v-model:open="isPasswordOpen"
      title="Alterar senha"
      description="Atualize sua senha de acesso."
      :dismissible="!isSavingPassword"
      :close="!isSavingPassword"
    >
      <template #body>
        <form
          id="profile-password-form"
          class="space-y-5"
          @submit.prevent="savePassword"
        >
          <UFormField label="Senha atual" required>
            <UInput
              v-model="currentPassword"
              type="password"
              autocomplete="current-password"
              placeholder="Digite sua senha atual"
              icon="i-lucide-lock"
              class="w-full"
              size="lg"
              :disabled="isSavingPassword"
            />
          </UFormField>

          <UFormField
            label="Nova senha"
            hint="M&iacute;nimo de 8 caracteres"
            required
          >
            <UInput
              v-model="newPassword"
              type="password"
              autocomplete="new-password"
              placeholder="Digite sua nova senha"
              icon="i-lucide-lock"
              class="w-full"
              size="lg"
              :disabled="isSavingPassword"
            />
          </UFormField>

          <UFormField label="Confirmar nova senha" required>
            <UInput
              v-model="confirmPassword"
              type="password"
              autocomplete="new-password"
              placeholder="Repita sua nova senha"
              icon="i-lucide-lock"
              class="w-full"
              size="lg"
              :disabled="isSavingPassword"
            />
          </UFormField>

          <UAlert
            color="neutral"
            variant="soft"
            icon="i-lucide-shield-check"
            description="Por seguran&ccedil;a, as outras sess&otilde;es ser&atilde;o desconectadas."
          />

          <UAlert
            v-if="passwordError"
            color="error"
            variant="soft"
            icon="i-lucide-circle-alert"
            :description="passwordError"
            role="alert"
          />
        </form>
      </template>

      <template #footer>
        <div class="grid w-full grid-cols-2 gap-3">
          <UButton
            color="neutral"
            variant="outline"
            size="lg"
            block
            :disabled="isSavingPassword"
            @click="() => { isPasswordOpen = false }"
          >
            Cancelar
          </UButton>

          <UButton
            type="submit"
            form="profile-password-form"
            color="primary"
            size="lg"
            block
            :loading="isSavingPassword"
            :disabled="isSavingPassword"
          >
            Alterar senha
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>