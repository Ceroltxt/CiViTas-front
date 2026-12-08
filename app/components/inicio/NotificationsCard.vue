<script setup lang="ts">
import type { NotificationItem } from '~/types'

withDefaults(defineProps<{
  items: NotificationItem[]
  loading?: boolean
  updating?: boolean
  error?: string | null
  hasMore?: boolean
  interactive?: boolean
}>(), {
  loading: false,
  updating: false,
  error: null,
  hasMore: false,
  interactive: false,
})

const emit = defineEmits<{
  read: [id: string]
  loadMore: []
  retry: []
}>()
</script>

<template>
  <div class="space-y-2">
    <div
      v-if="error"
      role="alert"
      class="rounded-lg bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
    >
      <p>{{ error }}</p>

      <button
        v-if="interactive"
        type="button"
        class="mt-2 cursor-pointer font-medium underline"
        :disabled="loading || updating"
        @click="emit('retry')"
      >
        Tentar novamente
      </button>
    </div>

    <div
      v-if="loading && items.length === 0"
      role="status"
      class="flex items-center justify-center gap-2 py-8 text-sm text-slate-500 dark:text-slate-400"
    >
      <UIcon
        name="i-heroicons-arrow-path"
        class="size-5 animate-spin"
      />
      Carregando notificações...
    </div>

    <div
      v-else-if="items.length === 0 && !error"
      class="flex flex-col items-center gap-2 py-8 text-center"
    >
      <UIcon
        name="i-heroicons-bell"
        class="size-8 text-slate-400"
      />

      <p class="text-sm font-medium text-slate-700 dark:text-slate-200">
        Nenhuma notificação
      </p>

      <p class="text-xs text-slate-500 dark:text-slate-400">
        Novas atualizações aparecerão aqui.
      </p>
    </div>

    <ul v-if="items.length > 0" class="space-y-1">
      <li
        v-for="item in items"
        :key="item.id"
      >
        <component
          :is="interactive ? 'button' : 'div'"
          :type="interactive ? 'button' : undefined"
          :disabled="interactive ? loading || updating || !item.unread : undefined"
          :aria-label="interactive && item.unread ? `Marcar como lida: ${item.title}` : undefined"
          class="flex w-full items-start gap-3 rounded-lg p-2 text-left transition-colors"
          :class="[
            item.unread
              ? 'bg-indigo-50/60 dark:bg-indigo-950/30'
              : '',
            interactive && item.unread && !loading && !updating
              ? 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/60'
              : '',
          ]"
          @click="interactive && item.unread && !loading && !updating && emit('read', item.id)"
        >
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-lg"
            :class="item.iconColor"
          >
            <UIcon :name="item.icon" class="size-5" />
          </span>

          <div class="min-w-0 flex-1">
            <p class="break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
              {{ item.title }}
            </p>

            <p class="break-words text-xs text-slate-500 dark:text-slate-400">
              {{ item.description }}
            </p>

            <p class="mt-1 text-xs text-slate-400">
              {{ item.time }}
            </p>
          </div>

          <span
            v-if="item.unread"
            class="mt-2 size-2 shrink-0 rounded-full bg-rose-500"
            aria-label="Não lida"
          />
        </component>
      </li>
    </ul>

    <button
      v-if="interactive && hasMore"
      type="button"
      class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium text-violet-600 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-violet-300 dark:hover:bg-violet-950/30"
      :disabled="loading || updating"
      @click="emit('loadMore')"
    >
      <UIcon
        v-if="loading"
        name="i-heroicons-arrow-path"
        class="size-4 animate-spin"
      />
      {{ loading ? 'Carregando...' : 'Carregar mais notificações' }}
    </button>
  </div>
</template>
