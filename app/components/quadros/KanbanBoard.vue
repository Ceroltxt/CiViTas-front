<script setup lang="ts">
import type { Task, StatusKey } from '~/types'

const props = withDefaults(defineProps<{
  tasks?: Task[]
  interactive?: boolean
  allStatuses?: boolean
  columns?: StatusKey[]
}>(), {
  interactive: true,
  allStatuses: false,
})

const emit = defineEmits<{
  move: [taskId: string, status: StatusKey]
  edit: [task: Task]
  delete: [taskId: string]
}>()

const defaultTasks = useBoardData()
const boardTasks = computed(() => props.tasks ?? defaultTasks)

const activeColumns = computed<StatusKey[]>(() => {
  const columns: StatusKey[] =
    props.columns && props.columns.length > 0
      ? props.columns.filter(status => status !== 'validar' && status !== 'fechada')
      : props.allStatuses
        ? ['a-fazer', 'em-andamento', 'em-revisao', 'atrasado', 'concluido', 'pausado', 'cancelado']
        : ['a-fazer', 'em-andamento', 'em-revisao', 'atrasado', 'concluido']

  if (boardTasks.value.some(task => task.status === 'fechada')) {
    columns.push('fechada')
  }

  return columns
})

const grouped = computed(() => groupByStatus(boardTasks.value))
const draggedTaskId = ref<string | null>(null)

function onDragStart(taskId: string) {
  draggedTaskId.value = null
  if (!props.interactive) return

  const task = boardTasks.value.find(
    item => String(item.id) === String(taskId)
  )

  if (!task || task.status === 'fechada') return

  draggedTaskId.value = taskId
}

function onDrop(status: StatusKey, taskId?: string) {
  const targetId = taskId || draggedTaskId.value
  if (props.interactive && status !== 'fechada' && targetId && boardTasks.value.some(
    task => String(task.id) === String(targetId)
      && task.status !== 'fechada'
      && task.status !== status
  )) {
    emit('move', targetId, status)
  }
  draggedTaskId.value = null
}
</script>

<template>
  <div class="scroll-thin -mx-1 flex items-start gap-5 overflow-x-auto px-1 pb-2">
    <QuadrosKanbanColumn
      v-for="status in activeColumns"
      :key="status"
      :status="status"
      :tasks="grouped[status] ?? []"
      :interactive="interactive && status !== 'fechada'"
      @drag-start="onDragStart"
      @drop="onDrop"
      @edit="emit('edit', $event)"
      @delete="emit('delete', $event)"
    />
  </div>
</template>
