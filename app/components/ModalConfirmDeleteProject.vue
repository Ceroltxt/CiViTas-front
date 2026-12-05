<script setup lang="ts">
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ confirmed: [confirmation: string] }>()

const confirmation = ref('')

watch(open, () => {
  confirmation.value = ''
})

const props = defineProps<{
  projectName?: string
  isLoading?: boolean
}>()
</script>

<template>
  <UModal v-model:open="open" :dismissible="!isLoading" :ui="{ content: 'max-w-md' }">
    <template #header>
      <div class="flex items-center gap-3">
        <span class="grid size-10 place-items-center rounded-xl bg-red-100 text-red-600 dark:bg-red-500/10">
          <UIcon name="i-heroicons-trash" class="size-5" />
        </span>
        <div>
          <h3 class="text-lg font-bold text-slate-800 dark:text-slate-100">Excluir Projeto</h3>
          <p class="text-sm text-slate-500">Esta ação não pode ser desfeita.</p>
        </div>
      </div>
    </template>

    <template #body>
      <p class="text-sm text-slate-600 dark:text-slate-400">
        Tem certeza que deseja excluir o projeto
        <strong class="text-slate-800 dark:text-slate-200">"{{ projectName }}"</strong>?
        Esta ação excluirá permanentemente as tarefas, subtarefas, registros de anexos e históricos vinculados. As equipes serão apenas desvinculadas e os registros de pontuação serão preservados.
      </p>

      <div class="mt-4 space-y-2">
        <label class="block text-sm font-semibold text-slate-700 dark:text-slate-300">
          Digite EXCLUIR para confirmar.
        </label>

        <UInput
          v-model="confirmation"
          placeholder="EXCLUIR"
          autocomplete="off"
          class="w-full"
          :disabled="isLoading"
        />
      </div>
    </template>

    <template #footer>
      <div class="flex justify-end gap-3">
        <UButton color="neutral" variant="outline" label="Cancelar" :disabled="isLoading" @click="() => { open = false }" />
        <UButton
          color="error"
          label="Excluir Projeto"
          :loading="isLoading"
          class="bg-red-600 hover:bg-red-700 text-white"
          :disabled="confirmation !== 'EXCLUIR' || isLoading"
          @click="() => { if (confirmation === 'EXCLUIR' && !isLoading) emit('confirmed', confirmation) }"
        />
      </div>
    </template>
  </UModal>
</template>
