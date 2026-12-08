<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps<{
  items: { label: string; value: string }[]
  placeholder: string
}>()

const model = defineModel<string>({ required: true })

const root = ref<HTMLElement | null>(null)
const opened = ref(false)
const search = ref('')

const selectedLabel = computed(() => {
  const selected = props.items.find(item => item.value === model.value)
  if (selected?.value === props.items[0]?.value) return ''
  return selected?.label ?? ''
})

function normalize(value: string) {
  return value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const filteredItems = computed(() => {
  const query = normalize(search.value)

  return props.items.filter((item, index) =>
    index === 0 || normalize(item.label).includes(query)
  )
})

function open() {
  if (opened.value) return
  search.value = ''
  opened.value = true
}

function close() {
  opened.value = false
  search.value = ''
}

function updateSearch(value: string) {
  search.value = value
  opened.value = true
}

function select(value: string) {
  model.value = value
  close()
}

function handleOutside(event: PointerEvent) {
  if (event.target instanceof Node &&
      !root.value?.contains(event.target)) {
    close()
  }
}

function handleFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node &&
      root.value?.contains(event.relatedTarget)) {
    return
  }
  close()
}

onMounted(() => {
  document.addEventListener('pointerdown', handleOutside, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleOutside, true)
})
</script>

<template>
  <div
    ref="root"
    class="relative w-full"
    @keydown.esc.stop="close"
    @focusout="handleFocusOut"
  >
    <UInput
      :model-value="opened ? search : selectedLabel"
      :placeholder="placeholder"
      :aria-label="placeholder"
      icon="i-heroicons-magnifying-glass"
      class="w-full"
      @focus="open"
      @click="open"
      @update:model-value="updateSearch"
    />

    <div
      v-if="opened"
      class="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900"
    >
      <ul class="max-h-60 overflow-y-auto py-1">
        <li
          v-for="item in filteredItems"
          :key="item.value"
        >
          <button
            type="button"
            class="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            @pointerdown.prevent
            @click="select(item.value)"
          >
            <span class="break-words">{{ item.label }}</span>

            <UIcon
              v-if="model === item.value"
              name="i-heroicons-check"
              class="size-4 shrink-0 text-violet-500"
            />
          </button>
        </li>

        <li
          v-if="filteredItems.length <= 1"
          class="px-3 py-3 text-center text-sm text-slate-400"
        >
          Nenhum resultado encontrado
        </li>
      </ul>
    </div>
  </div>
</template>